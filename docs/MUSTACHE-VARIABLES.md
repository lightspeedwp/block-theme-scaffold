# Mustache Variables Registry

This document describes the mustache variables used in the block theme scaffold and how they map to configuration schema fields.

## Overview

Mustache variables (`{{variable}}`) are placeholders in template files that get replaced during theme generation. The registry tracks all discovered variables across the scaffold:

- **Registry file**: `scripts/mustache-variables-registry.json`
- **Registry structure**: Records file locations, line numbers, usage counts, and inferred types
- **Discovery**: Scanned automatically from template files using `npm run scan:mustache`

## Registry Structure

Each variable in the registry includes:

```json
{
  "variable_name": {
    "name": "variable_name",
    "category": "core_identity",
    "type": "string",
    "format": "slug",
    "files": ["path/to/file.php"],
    "count": 5,
    "usage": [
      { "file": "path/to/file.php", "line": 42 }
    ]
  }
}
```

### Registry Fields

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Variable name (key) |
| `category` | string | Semantic category (see Categories section) |
| `type` | string | Inferred data type: `string`, `number`, `boolean`, `array`, `object` |
| `format` | string | Optional format hint: `url`, `email`, `semver`, `color`, `slug`, etc. |
| `files` | array | List of files where variable appears |
| `count` | number | Total occurrences across all files |
| `usage` | array | Detailed line-by-line usage with file path and line number |

## Categories

Variables are automatically categorized by their semantic meaning:

### Core Identity (`core_identity`)
Schema fields: `theme_slug`, `theme_name`, `namespace`, `description`

**Purpose**: Identify the theme uniquely.

**Example variables**:
- `theme_slug` → used in template part URIs, slugs
- `theme_name` → used in comments, headers
- `namespace` → used in PHP namespaces, class names

### Author Contact (`author_contact`)
Schema fields: `author_name`, `author_email`, `author_uri`, `year`

**Purpose**: Attribution and copyright.

**Example variables**:
- `author_name` → license headers, footer attribution
- `author_email` → footer, support links
- `year` → copyright notices

### Versioning (`versioning`)
Schema fields: `version`, `min_wp_version`, `min_php_version`

**Purpose**: Track compatibility and releases.

**Example variables**:
- `version` → theme header, readme.txt
- `min_wp_version` → theme.json `requires`
- `min_php_version` → function.php checks

### URLs (`urls`)
Schema fields: `author_uri`, `support_url`, `docs_url`, etc.

**Purpose**: Link to external resources.

**Example variables**:
- `author_uri` → theme header, footer
- `support_url` → readme.txt, theme URI
- `docs_url` → inline help links

### Design Colors (`design_colors`)
Schema fields: `primary_color`, `secondary_color`, `accent_color`, etc.

**Purpose**: Design system color tokens.

**Example variables**:
- `primary_color` → theme.json color palette
- `accent_color` → style variations
- `background_color` → default background

### Design Typography (`design_typography`)
Schema fields: `base_font_family`, `heading_font_family`, etc.

**Purpose**: Font stack and typography settings.

**Example variables**:
- `base_font_family` → theme.json fontFamilies
- `heading_font_family` → styles for headings
- `line_height` → custom CSS

### Design Layout (`design_layout`)
Schema fields: `content_width`, `spacing_unit`, `border_radius`, etc.

**Purpose**: Structural design decisions.

**Example variables**:
- `content_width` → max-width CSS, container queries
- `spacing_unit` → spacing scale calculations
- `border_radius` → component styles

### Content Strings (`content_strings`)
Schema fields: `copyright_text`, `footer_text`, `tagline`, etc.

**Purpose**: User-facing text content.

**Example variables**:
- `copyright_text` → footer HTML
- `tagline` → theme header, home page
- `skip_link_text` → accessibility link

### Images (`images`)
Schema fields: `logo_url`, `favicon_url`, `hero_image_url`

**Purpose**: Media assets.

**Example variables**:
- `logo_url` → header template part
- `favicon_url` → HTML head
- `hero_image_url` → homepage pattern

### Theme Metadata (`theme_metadata`)
Schema fields: `tags`, `textdomain`, `domain_path`, `audience`

**Purpose**: Theme registry and translation metadata.

**Example variables**:
- `tags` → theme.json (WordPress.org listing)
- `textdomain` → function.php, gettext calls
- `domain_path` → translation file paths

### UI Components (`ui_components`)
Schema fields: `button_style`, `card_style`, `border_style`

**Purpose**: Component-level design choices.

**Example variables**:
- `button_style` → theme.json variations
- `border_color` → custom CSS
- `card_padding` → spacing values

### Other (`other`)
Miscellaneous variables that don't fit other categories.

## Schema Field → Mustache Variable Mapping

### Top-Level Schema Fields

| Schema Field | Mustache Variable(s) | Type | Used In |
|--------------|----------------------|------|---------|
| `theme_slug` | `theme_slug` | string/slug | PHP files, URLs, slugs |
| `theme_name` | `theme_name` | string | Headers, comments, URIs |
| `namespace` | `namespace` | string/namespace | PHP namespaces, class names |
| `description` | `description` | string | theme.json, readme.txt |
| `author_name` | `author_name` | string | License headers, footer |
| `author_email` | `author_email` | string/email | Support links, headers |
| `author_uri` | `author_uri` | string/url | Footer, theme.json |
| `version` | `version` | string/semver | Headers, theme.json |
| `min_wp_version` | `min_wp_version` | string/semver | function.php, theme.json |
| `min_php_version` | `min_php_version` | string/semver | function.php checks |
| `license` | `license` | string/spdx | License headers |
| `license_url` | `license_url` | string/url | readme.txt links |

### Nested Schema Fields (design_system)

#### Colors (`design_system.colors`)

| Schema Field | Mustache Variable(s) | Example Usage |
|--------------|----------------------|---------------|
| `primary_color` | `primary_color` | theme.json colors, CSS variables |
| `secondary_color` | `secondary_color` | Accent elements, hover states |
| `accent_color` | `accent_color` | Buttons, links, highlights |
| `background_color` | `background_color` | Body background, sections |
| `text_color` | `text_color` | Foreground text, default |
| `border_color` | `border_color` | Dividers, outlines |

#### Typography (`design_system.typography`)

| Schema Field | Mustache Variable(s) | Example Usage |
|--------------|----------------------|---------------|
| `base_font_family` | `base_font_family`, `base_font` | theme.json fontFamilies |
| `heading_font_family` | `heading_font_family`, `heading_font` | H1-H6 font stacks |
| `code_font_family` | `code_font_family` | Pre, code element fonts |
| `line_height` | `line_height` | CSS custom properties |
| `font_weight` | `font_weight` | Font weight scales |

#### Layout (`design_system.layout`)

| Schema Field | Mustache Variable(s) | Example Usage |
|--------------|----------------------|---------------|
| `content_width` | `content_width`, `content_width_px` | CSS max-width values |
| `spacing_unit` | `spacing_unit` | Spacing scale base |
| `border_radius` | `border_radius` | Component styles |
| `gap_size` | `gap_size`, `gap` | Flex gap values |

## CLI Commands

### Display Summary
```bash
npm run scan:mustache
```
Shows a summary of discovered variables, top usage, and categories.

### Update Registry
```bash
npm run scan:mustache:registry
```
Discovers all variables and updates `scripts/mustache-variables-registry.json`. Reports added/removed variables.

### Fix Fixtures
```bash
npm run scan:mustache:fixtures
```
Updates the registry example fixture for tests and documentation.

### Output as JSON
```bash
npm run scan:mustache:json
```
Prints the registry as JSON (useful for scripts and CI).

### CI Validation (Fail if Out of Sync)
```bash
npm run scan:mustache:validate
# or with npm run-script syntax:
npm run-script scan:mustache:validate -- --ci-fail
```

Checks that the registry matches actual file usage. Fails if variables are:
- **Missing from registry**: Found in files but not recorded
- **Unused in files**: In registry but not found in any template

**Common CI usage**:
```yaml
# GitHub Actions
- run: npm run scan:mustache:validate
```

## Validation & Config

### Validate Configuration Against Registry

Ensure your `theme-config.json` supplies all required variables:

```bash
node scripts/scan-mustache-variables.js --validate theme-config.json
```

This checks:
- All discovered variables have corresponding config fields
- No extra unused config fields
- Derived variables (auto-computed) are properly ignored

## Extending the Registry

### Adding a New Variable

1. Add the mustache placeholder to your template: `{{my_variable}}`
2. Run: `npm run scan:mustache:registry`
3. Registry auto-detects the variable and infers its type
4. Commit the updated `scripts/mustache-variables-registry.json`

### Type & Format Inference

Types are inferred from variable names (heuristic-based):

| Pattern | Inferred Type | Format |
|---------|---------------|--------|
| `*_url`, `*_uri` | string | url |
| `*_email` | string | email |
| `*_color`, `*_colour` | string | color |
| `*_version` | string | semver |
| `*_slug` | string | slug |
| `*_json` | object | json |
| `is_*`, `has_*` | boolean | — |
| `*_count`, `*_number` | number | — |
| `*_ids`, `*_list`, `*_array`, `*_items` | array | — |
| `license` | string | spdx |
| `year` | string | year |
| (default) | string | — |

You can override inferred types by editing `scripts/mustache-variables-registry.json` manually.

## Tracking Changes Between Versions

The registry tracks **all versions** of variable usage. When generating a new theme:

1. Run `npm run scan:mustache:registry` to update the registry
2. Version control tracks changes in `scripts/mustache-variables-registry.json`
3. Use `git diff` to see what variables were added/removed/modified
4. This helps identify breaking changes when upgrading the scaffold

### Example: Finding Breaking Changes

```bash
# Compare registry between versions
git diff v1.0.0 v2.0.0 -- scripts/mustache-variables-registry.json

# See which variables were removed (breaking change)
# See which variables were added (new features)
# See which changed types (also breaking)
```

## References

- **Scanner source**: `scripts/scan-mustache-variables.js` (theme) and `scripts/utils/scan-core.js` (shared)
- **Registry format**: JSON with summary, variables by name, file locations, and usage
- **Theme config example**: `theme-config.json` (passed to `npm run generate-theme`)
- **Validation script**: `scripts/validation/validate-mustache-schema.js`
