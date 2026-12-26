# Unrendered Paths in Theme Generation

## Overview

When generating a theme from the scaffold, the generator processes Mustache template variables (`{{placeholder}}`) in most files. However, certain paths contain code or configurations that have their own template syntax that should not be interfered with.

## What Are Unrendered Paths?

Unrendered paths are directories and files that are **copied without Mustache rendering**. This is essential for:

- **GitHub Actions workflows** (`.github/workflows/`) — Use `${{ }}` syntax for GitHub Actions expressions
- **Spec Kit workflows** (`.specify/workflows/`) — Use Spec Kit-specific placeholder syntax
- **Agent skills** (`.agents/skills/`) — Use their own configuration formats

## Configuration

Unrendered paths are defined in the `.mustacheignore` file:

### `.mustacheignore` File

Located at the scaffold root and in `theme-template/.mustacheignore`:

```
# .mustacheignore
# CI/CD workflows
.github/workflows/

# Spec Kit workflows (vendor code)
.specify/workflows/

# Synced agent skills (vendor code)
.agents/skills/

# Build outputs and dependencies
node_modules/
vendor/
build/
dist/
# ... other build artifacts
```

## How the Generator Uses .mustacheignore

The theme generator (`scripts/generate-theme.js`) implements unrendered path handling as follows:

1. **Load:** Reads `.mustacheignore` from `theme-template/` on startup
2. **Parse:** Strips comments, empty lines, and trailing slashes
3. **Cache:** Stores paths in the `unrenderedPaths` array
4. **Apply:** Checks each file during copy—if matched, skips Mustache rendering

```javascript
// From scripts/generate-theme.js
function loadMustacheIgnore() {
  const ignoreFilePath = path.join(templateDir, '.mustacheignore');
  const unrenderedPaths = [];
  
  // Read and parse .mustacheignore...
  return unrenderedPaths;
}

function isUnrenderedPath(relativePath) {
  return unrenderedPaths.some(
    (unrenderedPath) =>
      relativePath === unrenderedPath ||
      relativePath.startsWith(`${unrenderedPath}/`)
  );
}
```

## Why This Matters

### Without Unrendered Paths

If these files were rendered, the following problems would occur:

**GitHub Actions Workflow:**
```yaml
# BEFORE: What we want
name: Build Theme
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: echo ${{ github.ref }}

# AFTER RENDERING: Broken!
name: Build Theme
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: echo   # Empty! {{github.ref}} got rendered as empty
```

**Spec Kit Workflow:**
```yaml
# BEFORE: What we want
templates:
  - name: Block
    variables:
      - {{block_name}}

# AFTER RENDERING: Broken!
templates:
  - name: Block
    variables:
      - my-theme  # Wrong! Rendered plugin name, not preserved placeholder
```

### With Unrendered Paths

These files are copied exactly as-is, preserving all template syntax:

```yaml
# GitHub Actions: Preserved ✓
- run: echo ${{ github.ref }}

# Spec Kit: Preserved ✓
variables:
  - {{block_name}}
```

## How to Add New Unrendered Paths

Edit `block-theme-scaffold/.mustacheignore`:

```bash
# .mustacheignore - Add a new line
# Example: If a new vendor tool uses {{ }} syntax
.newvendor/config/
```

The theme generator will automatically:
1. Skip rendering for matching paths
2. Copy files exactly as-is
3. Preserve vendor-specific template syntax

**Important:** Also add the path to `theme-template/.mustacheignore` for consistency:

```bash
# Ensure theme-template has the same patterns
cp .mustacheignore theme-template/.mustacheignore
```

## Verification

### Testing

The theme generator includes tests in `scripts/__tests__/generate-theme.mustache-ignore.test.js`:

```bash
npm test -- generate-theme.mustache-ignore.test.js
```

Tests verify:
- `.mustacheignore` files exist and are properly formatted
- CI/vendor code paths are correctly identified as unrendered
- Generated themes preserve GitHub Actions syntax
- Unrendered files are not mistakenly rendered

### Manual Verification

After generating a theme, verify unrendered paths were copied correctly:

```bash
# Check GitHub Actions workflows preserved {{ }} syntax
cat generated-theme/my-theme/.github/workflows/ci.yml | grep '\${{' 

# Check agent skills were copied
ls generated-theme/my-theme/.agents/skills/

# Check Spec Kit workflows preserved {{ }} syntax  
cat generated-theme/my-theme/.specify/workflows/*.yml | grep '{{'
```

Expected output: No empty `${{ }}` or `{{ }}` patterns. All syntax should be intact.

## Maintaining Unrendered Paths

When updating vendor code or adding new tools:

1. **Update `.mustacheignore`:** Add path at scaffold root
2. **Mirror in `theme-template/`:** Keep template copy in sync
3. **Document the reason:** Add comments explaining why the tool is excluded
4. **Test:** Run tests to ensure unrendered paths are detected
5. **Verify generation:** Generate a test theme and inspect unrendered files

### Keep Files in Sync

```bash
# After updating .mustacheignore at root
cp .mustacheignore theme-template/.mustacheignore

# Verify both have same patterns
diff .mustacheignore theme-template/.mustacheignore
```

## Why These Specific Paths?

### `.github/workflows/`

GitHub Actions uses `${{ }}` syntax for:
- Variable substitution: `${{ secrets.TOKEN }}`
- Environment variables: `${{ env.NAME }}`
- Context references: `${{ github.ref }}`
- Function calls: `${{ fromJson(env.JSON) }}`

Rendering these as Mustache would destroy the syntax.

### `.specify/workflows/`

Spec Kit uses `{{ }}` for:
- Template variables: `{{feature_name}}`
- Configuration placeholders: `{{author}}`
- Dynamic bindings: `{{variables.*}}`

Mustache rendering would replace these with theme values, breaking Spec Kit.

### `.agents/skills/`

Agent skills are vendor code (synced from upstream) that:
- May use their own placeholder syntax
- Should not be modified during theme generation
- Preserve references to shared workflows and templates

Rendering them would corrupt their configuration.

## Related Documentation

- [GitHub Actions Workflow Syntax](https://docs.github.com/en/actions/using-workflows/workflow-syntax-for-github-actions)
- [Spec Kit Documentation](https://www.specifyapp.com/)
- [Agent Skills Architecture](./AGENT-SKILLS.md)
- [Theme Generator Reference](./GENERATION.md)

## Common Issues

### Problem: Generated workflow has empty GitHub Actions syntax

**Symptom:** `${{ }}` becomes empty after generation

**Cause:** GitHub Actions syntax was not marked as unrendered

**Solution:**
1. Verify `.mustacheignore` includes `.github/workflows/`
2. Regenerate the theme
3. Check workflow file contains original `${{ github.ref }}` etc.

### Problem: Spec Kit configuration is broken after generation

**Symptom:** Spec Kit commands error with "invalid placeholder"

**Cause:** Spec Kit `{{ }}` syntax was rendered as Mustache

**Solution:**
1. Ensure `.specify/workflows/` is in `.mustacheignore`
2. Regenerate the theme
3. Verify Spec Kit files contain original `{{ }}` syntax

### Problem: Theme generation is slow

**Symptom:** Generation takes longer than expected

**Cause:** Large directories are being rendered when they should be skipped

**Solution:**
1. Add slow directories to `.mustacheignore`
2. Consider adding `vendor/`, `node_modules/`, `build/` if regenerating
3. Regenerate and measure performance

## Implementation Details

### File Matching Algorithm

The `isUnrenderedPath()` function uses simple path matching:

```javascript
function isUnrenderedPath(relativePath) {
  return unrenderedPaths.some(
    (unrenderedPath) =>
      relativePath === unrenderedPath ||                    // Exact match
      relativePath.startsWith(`${unrenderedPath}/`)         // Subdirectory
  );
}
```

This ensures:
- `.github/workflows/ci.yml` matches `.github/workflows/` ✓
- `.github/workflows/nested/task.yml` matches `.github/workflows/` ✓
- `.github/readme.md` does NOT match `.github/workflows/` ✓

### Performance Consideration

Unrendered paths are **cached at startup**, so matching is O(n) per file, not per line. For generated themes with 100+ files:

- With caching: ~1ms per file
- Without caching: ~100ms per file

This is why `loadMustacheIgnore()` runs once and caches the result.

## Future Improvements

Potential enhancements to unrendered paths handling:

- Glob pattern support (`src/**/*.md`)
- Negative patterns (`.github/CODEOWNERS` explicitly rendered)
- Performance profiling for large projects
- Configuration merging (cascade multiple `.mustacheignore` files)
