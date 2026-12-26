# Mustache Variables Registry

This document describes the mustache variable system in block-theme-scaffold and how to work with the registry.

## Overview

The theme generator uses **mustache variables** (e.g., `{{theme_name}}`, `{{author}}`) in template files to inject user-provided configuration into generated themes. The **registry** tracks all discovered variables across the codebase, documenting their usage, type, format, and category.

**Key files:**
- `scripts/scan-mustache-variables.js` — CLI tool for scanning and validating
- `scripts/mustache-variables-registry.json` — Registry of all discovered variables
- `scripts/utils/scan-core.js` — Shared scanning logic
- `scripts/utils/schema-to-variables-mapping.js` — Maps config schema to variables
- `scripts/utils/registry-diff.js` — Compares registry versions

## Registry Structure

The registry is a JSON file with this structure:

```json
{
  "summary": {
    "totalFiles": 681,
    "filesWithVariables": 222,
    "uniqueVariables": 171,
    "totalOccurrences": 2126
  },
  "variables": {
    "theme_name": {
      "name": "theme_name",
      "category": "core_identity",
      "files": ["theme-template/style.css", "theme-template/readme.txt"],
      "count": 5,
      "usage": [
        { "file": "theme-template/style.css", "line": 42 },
        { "file": "theme-template/readme.txt", "line": 1 }
      ],
      "type": "string",
      "format": null
    }
  }
}
```

**Fields:**
- `name` — Variable name (without mustache syntax)
- `category` — Semantic category (e.g., `core_identity`, `design_colors`, `versioning`)
- `files` — List of files where this variable appears
- `count` — Total occurrences across all files
- `usage` — Detailed usage: file path and line number for each occurrence
- `type` — Inferred type (`string`, `number`, `boolean`, `array`, `object`)
- `format` — Inferred format (e.g., `color`, `url`, `email`, `semver`, `slug`, `namespace`)

## Variable Categories

Variables are organized into categories for easier discovery and validation:

| Category | Purpose | Examples |
|----------|---------|----------|
| `core_identity` | Theme name, slug, description | `theme_slug`, `theme_name`, `namespace` |
| `author_contact` | Author name, email, URL | `author`, `author_email`, `year` |
| `versioning` | Version info | `version`, `min_wp_version`, `tested_wp_version` |
| `urls` | Links and URIs | `theme_uri`, `support_url`, `docs_url` |
| `license` | License info | `license`, `license_uri` |
| `design_colors` | Color variables | `primary_color`, `accent_color` |
| `design_typography` | Font and text styling | `base_font`, `line_height` |
| `design_layout` | Spacing and sizing | `content_width`, `spacing_unit` |
| `content_strings` | Copy and UI text | `skip_link_text`, `copyright_text` |
| `images` | Image paths and assets | `logo_image`, `favicon` |
| `theme_metadata` | Tags and metadata | `theme_tags`, `textdomain` |
| `ui_components` | Buttons, borders, etc. | `button_style`, `border_width` |
| `other` | Uncategorized variables | Various |

## Variable Types and Formats

The scanner infers type and format based on naming conventions:

### Type Inference

| Type | Pattern | Example |
|------|---------|---------|
| `string` | Default | `theme_name`, `description` |
| `boolean` | Starts with `is_` or `has_` | `is_responsive`, `has_sidebar` |
| `number` | Ends with `_count`, `_number` | `column_count`, `font_size_number` |
| `array` | Ends with `_ids`, `_list`, `_array`, `_items` | `color_ids`, `font_list` |
| `object` | Ends with `_json` | `metadata_json` |

### Format Inference

| Format | Pattern | Use Case |
|--------|---------|----------|
| `url` | Ends with `_url` or `_uri` | Theme URI, support links |
| `email` | Ends with `_email` | Author email, support email |
| `color` | Ends with `_color` or `_colour` | Color values |
| `slug` | Variable is `slug` or ends with `_slug` | URL-safe identifiers |
| `namespace` | Variable is `namespace` | PHP namespace (e.g., `Acme\Theme`) |
| `semver` | Variable is `version` or ends with `_version` | Semantic version (e.g., `1.0.0`) |
| `year` | Variable is `year` | Current/copyright year |
| `spdx` | Variable is `license` | SPDX license identifier |

## Schema to Variables Mapping

The theme configuration schema (`theme-config.schema.json`) defines user input fields. These fields map to mustache variables that templates receive.

### How Mapping Works

1. **Direct pass-through:** `author` field → `{{author}}` variable
2. **Flattened paths:** `design_system.colors.primary_color` → `{{primary_color}}` variable
3. **Derived:** Some variables are computed during generation, not from config

### Key Mappings

```
Configuration Field          →  Mustache Variable
─────────────────────────────────────────────────
slug                        →  theme_slug
name                        →  theme_name
description                 →  description
author                      →  author
author_uri                  →  author_uri
version                     →  version
license                     →  license
theme_uri                   →  theme_uri

design_system.colors.primary_color  →  primary_color
design_system.colors.secondary_color → secondary_color
design_system.typography.base_font  →  base_font
```

### Derived Variables

These are **not** provided by the user; they're computed during theme generation:

- `year` — Current year
- `namespace` — Computed from `slug` (e.g., `Acme\Theme`)
- `support_url` — Computed from `theme_uri` or config
- `support_email` — Computed from `author_email` if provided
- `docs_url` — Computed from repository or theme URI
- `created_date` — Generation timestamp
- `updated_date` — Generation timestamp

## Working with the Registry

### View Summary

```bash
npm run scan:mustache
```

Shows:
- Total files scanned
- Files with variables
- Unique variables discovered
- Usage counts
- Variables by category
- Top 20 most-used variables

### Update Registry

When you add new variables to templates or modify existing ones:

```bash
npm run scan:mustache:registry
```

This will:
1. Scan all template files
2. Discover new/changed/removed variables
3. Update `scripts/mustache-variables-registry.json`
4. Report discrepancies

### Validate Registry

In CI/CD, ensure registry stays in sync:

```bash
npm run scan:mustache:validate
```

Fails if:
- Variables in files are missing from registry
- Variables in registry are unused in files

### Generate Mapping Documentation

Document the schema → variable mapping:

```bash
npm run validate:mustache:mapping:doc
```

Outputs markdown showing all field → variable mappings.

### Validate Mapping

Check that all discovered variables are accounted for:

```bash
npm run validate:mustache:mapping
```

Reports:
- Unmapped variables (found in templates, not in schema)
- Variables only in schema (not used in templates)
- Validation status

## Registry Validation and CI

### Pre-commit

The registry should stay in sync with templates. Use the update command before committing:

```bash
npm run scan:mustache:registry
git add scripts/mustache-variables-registry.json
git commit -m "docs: update mustache variables registry"
```

### CI/CD Pipeline

Add to your GitHub Actions workflow:

```yaml
- name: Validate Mustache Registry
  run: npm run scan:mustache:validate

- name: Validate Schema Mapping
  run: npm run validate:mustache:mapping
```

This ensures:
1. Registry matches actual file usage (no undocumented variables)
2. All variables are accounted for in the config schema
3. Developer changes don't break the registry

## Troubleshooting

### "Variable found in files but not in registry"

Run the update command:
```bash
npm run scan:mustache:registry
```

Then review changes and commit.

### "Variable in registry not found in any file"

The variable was removed from templates but left in the registry. Options:
1. Add it back to templates if it was removed by mistake
2. Delete from registry if intentionally removed:
   ```bash
   npm run scan:mustache:registry
   ```

### "Unmapped variable in schema validation"

A variable is used in templates but not provided by the schema. Either:
1. Add the field to `theme-config.schema.json`
2. Update the mapping in `scripts/utils/schema-to-variables-mapping.js`
3. If it's derived, add it to the `_derived` section

### "Missing fields in schema"

Check if schema fields are missing mappings in `schema-to-variables-mapping.js`. The mapping should include every field that generates a variable.

## For Developers

### Adding a New Variable

1. Use `{{variable_name}}` in templates
2. Run `npm run scan:mustache:registry`
3. Update mapping in `scripts/utils/schema-to-variables-mapping.js` if applicable
4. If it needs user input, add to `theme-config.schema.json`
5. Commit registry changes

### Naming Conventions

Follow these patterns so types/formats are inferred correctly:

- **Boolean flags:** `is_responsive`, `has_sidebar`, `enable_dark_mode`
- **Colors:** `primary_color`, `accent_color`, `border_color`
- **URLs:** `theme_uri`, `docs_url`, `support_url`
- **Emails:** `author_email`, `support_email`, `business_email`
- **Counts/Numbers:** `column_count`, `font_size_number`, `max_width`
- **Collections:** `color_ids`, `font_list`, `pattern_array`
- **Slug/Identifier:** `theme_slug`, `component_slug`
- **Version:** `version`, `min_wp_version`, `php_version`

### Type Validation

Before releasing a generated theme, verify variables are correctly typed:

```bash
npm run scan:mustache
```

Look for:
- Unexpected formats (e.g., a URL variable without `format: 'url'`)
- Misnamed variables that break type inference
- Missing type/format annotations

## Related Files

- **Registry:** `scripts/mustache-variables-registry.json`
- **Scanner:** `scripts/scan-mustache-variables.js`
- **Scanning Core:** `scripts/utils/scan-core.js`
- **Schema Mapping:** `scripts/utils/schema-to-variables-mapping.js`
- **Change Tracking:** `scripts/utils/registry-diff.js`
- **Tests:** `scripts/__tests__/registry-operations.test.js`, `scripts/__tests__/schema-to-variables-mapping.test.js`
- **Config Schema:** `.github/schemas/theme-config.schema.json`
- **Registry Schema:** `.github/schemas/mustache-variables-registry.schema.json`

## See Also

- [Block Theme Generator](./BLOCK_THEME_GENERATOR.md) — How templates use variables
- [Configuration Schema](../.github/schemas/theme-config.schema.json) — User input format
- [Registry Schema](../.github/schemas/mustache-variables-registry.schema.json) — Registry format
