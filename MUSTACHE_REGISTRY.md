# Mustache Variable Registry

**Status**: ✅ Complete and validated

This document describes the finalized mustache variable registry infrastructure for the block-theme-scaffold. All components are implemented, tested, and passing validation.

## Overview

The mustache variable registry is a comprehensive system for tracking, documenting, and validating all `{{mustache}}` variables used in WordPress block theme templates.

**What it does:**
- Discovers all mustache variables in template files
- Maintains a registry of variable usage (files, line numbers, occurrence counts)
- Maps variables to schema configuration fields
- Validates that the registry stays in sync with actual template usage
- Ensures all variables are accounted for in schema or marked as derived

## Registry Files

### `scripts/mustache-variables-registry.json`
The authoritative registry file containing:
- **summary**: Statistics about total files scanned, unique variables, and usage counts
- **variables**: Complete mapping of each variable with metadata
  - `name`: Variable identifier
  - `category`: Classification (design_colors, versioning, content_strings, etc.)
  - `files`: Array of files where variable is used
  - `count`: Total occurrences across all files
  - `usage`: Array of specific locations (file + line number)

**Current Status**:
- 195 unique variables discovered
- 2,280 total occurrences
- Across 250 files

## Core Components

### 1. Scanning & Registry Management

**Script**: `scripts/scan-mustache-variables.js`

**Commands**:
```bash
npm run scan:mustache                  # Display summary
npm run scan:mustache:registry         # Update registry from current files
npm run scan:mustache:fixtures         # Update fixture for testing
npm run scan:mustache:json             # Output registry as JSON
npm run scan:mustache:validate         # CI mode: fail if registry out of sync
```

**Features**:
- Uses shared `scan-core.js` for consistent file traversal
- Handles mustache patterns: `{{variable}}`, `{{filter.variable}}`, `{{variable|filter}}`
- Excludes GitHub Actions expressions (`${{ ... }}`)
- Categorizes variables automatically
- Tracks precise line numbers for each occurrence

### 2. Validation Infrastructure

**Script**: `scripts/validation/validate-mustache-schema.js`

**Command**:
```bash
npm run validate:mustache              # Full validation
npm run validate:mustache --ci-fail    # CI mode (exit 1 on failure)
npm run validate:mustache --json       # JSON output
npm run validate:mustache --verbose    # Detailed output
```

**Validations Performed**:
1. **Registry Structure**: Ensures JSON is valid and contains required fields
2. **Registry Accuracy**: Re-scans files and compares with registry
   - Detects missing variables (found in files but not in registry)
   - Detects unused variables (in registry but not found in files)
3. **Schema Mapping**: Validates all variables are accounted for
   - Maps to schema configuration fields, OR
   - Marked as derived (computed) variables

**Output**:
```
✅ Mustache Variable Registry Validation
   Status: PASSED
   Errors: 0
   Warnings: 0

✨ Registry is valid and in sync!
```

### 3. Schema-to-Variables Mapping

**Script**: `scripts/utils/schema-to-variables-mapping.js`

**Commands**:
```bash
npm run validate:mustache:mapping      # Validate mapping
npm run validate:mustache:mapping:doc  # Generate documentation
```

**Features**:
- Maps theme-config.schema.json fields to mustache variables
- Tracks field transformations (e.g., `slug` → `{{theme_slug}}`)
- Identifies derived variables (computed, not user-provided)
- Builds reverse mappings (variable → field)
- Generates comprehensive documentation

**Mapping Categories**:

**Direct Fields** (135 total):
- Core identity: `slug`, `name`, `description`, `author`, etc.
- Versioning: `version`, `min_wp_version`, `tested_wp_version`, etc.
- Design system: Colors (9x9 color ramps), typography, spacing
- Content settings: Excerpt length, featured image sizes, gallery dimensions
- URLs and contact: `theme_uri`, `author_uri`, `support_site_url`, etc.

**Derived Variables** (91 total):
- Date/Time: `year`, `date`, `iso_date`, `YYYYMMDD`, `created_date`, `updated_date`
- Computed: `namespace`, `js_namespace`, `domain`
- Example/Test: Variables used in documentation and test files
- Workflow Context: Agent automation variables, task context
- Collected: Variables aggregated from multiple sources

### 4. Shared Scanning Core

**Script**: `scripts/utils/scan-core.js`

Used by both plugin and theme scaffolds:
- **buildRegistry()**: Discovers all mustache variables in files
- **sortVariablesAlphabetically()**: Sorts results by usage
- **flattenConfig()**: Flattens nested config objects
- **isDerivedVariable()**: Checks if variable is computed

**Supported file types**: `.php`, `.js`, `.json`, `.md`, `.css`, `.scss`, `.html`, `.txt`, `.yml`, `.yaml`

## Testing

### Test Files
- `scripts/validation/__tests__/validate-mustache-schema.test.js` (8 tests)
- `scripts/utils/__tests__/schema-to-variables-mapping.test.js` (20 tests)

### Running Tests
```bash
npm run test:js                                              # All tests
npm run test:js -- scripts/validation/__tests__             # Validation tests
npm run test:js -- scripts/utils/__tests__                  # Mapping tests
npm run test:js:coverage                                    # With coverage
```

**Test Coverage**:
- Registry structure validation
- Registry accuracy (file scan comparison)
- Schema mapping consistency
- Derived variable identification
- Field-to-variable mappings
- Reverse variable-to-field mappings

## CI Integration

The registry validation is designed for CI/CD pipelines:

```bash
npm run validate:mustache -- --ci-fail
```

**Exit codes**:
- `0`: Registry is valid and in sync
- `1`: Validation failed (mismatches detected)

**Typical CI Usage** (in GitHub Actions):
```yaml
- name: Validate Mustache Registry
  run: npm run validate:mustache -- --ci-fail
```

## Workflow: Keeping Registry In Sync

### When you add new template variables:

1. Use variables in your templates: `{{my_new_var}}`
2. Run scanner to discover new variables:
   ```bash
   npm run scan:mustache:registry
   ```
3. Add to schema-to-variables-mapping if needed:
   ```bash
   # Edit scripts/utils/schema-to-variables-mapping.js
   # Add field mapping or mark as derived
   ```
4. Validate mapping:
   ```bash
   npm run validate:mustache:mapping
   ```
5. Verify full validation passes:
   ```bash
   npm run validate:mustache
   ```

### When you remove/rename variables:

1. Update templates
2. Rescan:
   ```bash
   npm run scan:mustache:registry
   ```
3. Validate the registry is clean:
   ```bash
   npm run validate:mustache
   ```

## Registry Statistics

**Current State** (as of this implementation):

- **Total Files Scanned**: 577 files across 4 directories
- **Files With Variables**: 250 files
- **Unique Variables**: 195 variables
- **Total Occurrences**: 2,280 placeholders

**Top Variables by Usage**:
1. `{{theme_slug}}` - 722 occurrences (77 files)
2. `{{theme_name}}` - 258 occurrences (66 files)
3. `{{version}}` - 150 occurrences (39 files)
4. `{{author}}` - 61 occurrences (16 files)
5. `{{slug}}` - 54 occurrences (9 files)

**Variables by Category**:
- Design Colors: 42 variables (9x9 color ramps)
- Design Typography: 13 variables
- Content Strings: 18 variables
- URLs: 14 variables
- Author/Contact: 12 variables
- Versioning: 6 variables
- Core Identity: 4 variables
- Other: 69 variables

## Documentation

### Auto-generated Documentation

```bash
npm run validate:mustache:mapping:doc
```

Generates comprehensive markdown mapping all schema fields to their generated variables and documentation for derived variables.

### Mapping Schema

The schema-to-variables mapping is defined in `scripts/utils/schema-to-variables-mapping.js`:

```javascript
const FIELD_TO_VARIABLES = {
  'slug': ['theme_slug'],
  'design_system.colors.primary_color': ['primary_color'],
  // ... 135+ field mappings
  _derived: {
    'year': 'computed from current date',
    // ... 91+ derived variable definitions
  }
};
```

## Troubleshooting

### "Registry validation failed"

**Problem**: `npm run validate:mustache` reports errors

**Solutions**:
1. **Variables found in files but not in registry**:
   ```bash
   npm run scan:mustache:registry  # Update registry
   ```

2. **Variables not in schema**:
   ```bash
   # Edit schema-to-variables-mapping.js
   # Either add field mapping or mark as _derived
   npm run validate:mustache:mapping
   ```

3. **Registry out of sync in CI**:
   - Ensure registry file is committed and up-to-date
   - Run scanner locally and commit changes

### "Variables in registry not found in files"

**Likely cause**: Variables were removed/renamed in templates

**Solution**:
```bash
npm run scan:mustache:registry  # Update registry to remove stale entries
npm run validate:mustache      # Verify clean
```

## Related Files

- `theme-config.schema.json` - Theme configuration schema
- `scripts/generate-theme.js` - Theme generator (uses variables)
- `.mustacheignore` - Files to exclude from scanning
- `.github/workflows/` - CI workflows

## Standards

The registry infrastructure follows these patterns:

1. **Variable Naming**: `snake_case`, hierarchical (e.g., `design_system.colors.primary`)
2. **Registry Format**: JSON with metadata for each variable
3. **Validation**: Three-layer approach (structure, accuracy, schema mapping)
4. **Documentation**: Auto-generated from mapping definitions
5. **Testing**: Unit tests for core functions

## Future Enhancements

Possible additions:
- Variable usage analytics (most/least used)
- Deprecation tracking
- Variable migration guides
- IDE autocomplete via JSON schema
- Validation in pre-commit hooks
- Performance optimization for large registries

## Completion Checklist

✅ **Scanning & Registry**:
- Core scanning logic shared between plugin and theme
- Registry file created and maintained
- NPM scripts for all operations

✅ **Validation**:
- Structure validation implemented
- Accuracy validation (re-scans vs registry)
- Schema mapping validation
- CI-fail mode for pipelines

✅ **Mapping**:
- 135 schema fields → variables mappings
- 91 derived variables documented
- Bidirectional field ↔ variable mappings

✅ **Testing**:
- 28 total tests passing
- Structure, accuracy, and mapping validation tested
- Schema consistency tests

✅ **Documentation**:
- Auto-generated mapping documentation
- This comprehensive guide
- Variable categorization and statistics
- Troubleshooting guide

---

**Last Updated**: December 26, 2026
**Version**: 1.0.0
**Status**: Production Ready ✅
