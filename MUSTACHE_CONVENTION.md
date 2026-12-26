# Mustache Template Convention

## Overview

All files in `theme-template/` that contain [mustache](https://mustache.github.io/) placeholders must use the `.mustache` file extension. This convention:

- **Signals intent** — clearly identifies which files are templates to be processed by the mustache renderer
- **Enables tooling** — build tools can easily identify and process template files
- **Improves IDE support** — editors can apply mustache syntax highlighting and formatting
- **Clarifies maintenance** — developers immediately know a file will have variables substituted during generation

## Convention

### File Extensions

Files containing mustache variables (`{{variable}}`, `{{#section}}...{{/section}}`, etc.) must end with `.mustache`:

✅ **Correct:**
- `README.md.mustache`
- `theme.json.mustache`
- `functions.php.mustache`

❌ **Incorrect:**
- `README.md` (if it contains mustache variables — missing `.mustache`)
- `theme.json` (if it contains mustache variables — missing `.mustache`)

### Why Double Extension?

The pattern `filename.type.mustache` is used so that:

1. The final filename after substitution is correct: `README.md` (not `README.md.mustache`)
2. The `.mustache` extension signals that the file needs processing
3. Build tools know to strip the `.mustache` extension before generating the theme
4. IDEs can apply proper syntax highlighting for the base file type (Markdown, JSON, PHP, etc.)

### Exceptions

Files in directories listed in `.mustacheignore` are copied without mustache processing and do not need the `.mustache` extension. See `.mustacheignore` for the full list.

## Build Process

When generating a theme from this scaffold:

1. The generator reads all files in `theme-template/`
2. Files with `.mustache` extension are processed through the mustache engine
3. Variables like `{{theme_name}}`, `{{author}}`, etc. are substituted
4. The `.mustache` extension is removed from the output
5. Result: `theme-template/functions.php.mustache` → `my-theme/functions.php`

## Adding New Template Files

When adding new template files to the scaffold:

1. **Add mustache variables** to the file for values that should vary per generated theme
2. **Name the file** with `.mustache` extension after the file type
3. **Examples:**
   - `custom-block.jsx.mustache`
   - `theme-styles.json.mustache`
   - `config.{{theme_slug}}.php.mustache`

## Verification

To verify all template files follow the convention:

```bash
# Find files with mustache variables but missing .mustache extension
find theme-template -type f ! -name "*.mustache" ! -path "*node_modules*" \
  -exec grep -l "{{" {} \; | grep -v ".mustacheignore"
```

If this returns any files outside of `.mustacheignore` paths, they need the `.mustache` extension added.
