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

### Skipping mustache rendering: `.mustacheignore`

The `.mustacheignore` file (at `theme-template/.mustacheignore`) lists paths that should be copied without mustache rendering. This is essential for files that contain their own template syntax:

- **GitHub Actions workflows** (`.github/workflows/`) use `${{ }}` syntax
- **Gemini commands** (`.gemini/commands/`) use `{{ }}` for Gemini-specific placeholders
- **Spec Kit workflows** (`.specify/workflows/`) use `{{ }}` for Spec Kit substitutions
- **Vendored agent skills** (`.agents/skills/`) are unmodified upstream copies

**When to add new unrendered paths:**

1. **If adding files with conflicting template syntax**: Does the file use `{{ }}` or similar syntax that would clash with mustache? Add the path to `.mustacheignore`.
2. **If vendoring external files**: Are these unmodified copies (e.g., from WordPress core or another upstream)? Add the path to prevent accidental rendering.
3. **If adding CI/tooling configs**: Do these have their own template language (GitHub Actions, Spec Kit, Terraform, CloudFormation)? Add the path.

Format: one path per line, relative to `theme-template/`. Lines starting with `#` are comments. The generator will copy files in these paths unchanged, preserving their original syntax.

## Build Process

When generating a theme from this scaffold:

1. The generator reads all files in `theme-template/`
2. Files matching paths in `.mustacheignore` are copied unchanged (no rendering)
3. Files with `.mustache` extension are processed through the mustache engine
4. Variables like `{{theme_name}}`, `{{author}}`, etc. are substituted
5. The `.mustache` extension is removed from the output
6. Result: `theme-template/functions.php.mustache` → `my-theme/functions.php`

Files in `.mustacheignore` paths like `.github/workflows/` are copied as-is, preserving syntax like `${{ }}` and `{{ }}`.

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

## Troubleshooting

**Generated theme has broken syntax in CI files:**
- Check that the file's path is listed in `.mustacheignore`
- Verify the path is relative to `theme-template/`
- Ensure there are no typos in the path

**Files are being rendered but shouldn't be:**
- Add the path to `.mustacheignore` before regenerating
- Files that use `${{ }}` (GitHub Actions), `{{ }}` (Gemini, Spec Kit), or other template syntax must be in `.mustacheignore`

**Files aren't being rendered but should be:**
- Ensure the file has the `.mustache` extension
- Check that it's NOT in `.mustacheignore`
