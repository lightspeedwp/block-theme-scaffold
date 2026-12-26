---
title: {{theme_name}} Development
description: Setup and contribution guide for {{theme_name}} block theme development
type: Guide
last_updated: 2026-12-26
---

# {{theme_name}} Development

Quick start guide for {{theme_name}} block theme development. See [docs/](docs/) for comprehensive guides.

## Prerequisites

- [Node.js](https://nodejs.org/) 26.13.0 or later (see `.nvmrc`)
- [npm](https://www.npmjs.com/) 10 or later
- [Composer](https://getcomposer.org/) (for PHP dependencies)

## Installation & Setup

1. **Install dependencies:**

   ```bash
   npm install && composer install
   ```

   > **Note on scripts:** npm 11+ only runs install scripts with `allowScripts` approval. This theme's dependencies use prebuilt binaries, so no approval needed.

2. **Start the WordPress environment:**

   ```bash
   npm run env:start
   # Visit: http://localhost:8888
   ```

3. **Start development mode:**

   ```bash
   npm run start
   ```

## Development Scripts

**Build:**

- `npm run start` - Watch mode with hot reload
- `npm run build` - Production build

**Quality:**

- `npm run lint` - Run all linters (JavaScript, CSS, JSON, Markdown, PHP)
- `npm run format` - Format code with Prettier
- `npm run test` - Run all tests

**Testing:**

- `npm run test:unit` - Vitest unit tests (JavaScript)
- `npm run test:e2e` - Playwright end-to-end tests (requires `npm run env:start`)
- `composer run test` - PHPUnit tests (PHP)

**Environment:**

- `npm run env:start` - Start local WordPress with wp-env
- `npm run env:stop` - Stop the local environment
- `npm run env:destroy` - Clean up the environment completely

## Project Structure

| Path | Purpose |
| --- | --- |
| `src/` | Build source (blocks, scripts, styles) |
| `inc/` | PHP code (functions, helpers) |
| `patterns/` | Block patterns for the theme |
| `templates/` | Block templates |
| `parts/` | Template parts |
| `theme.json` | Theme settings and styles |
| `tests/` | All tests (unit, e2e) |
| `phpunit/` | PHP unit tests and PHPStan bootstrap |
| `docs/` | Theme documentation |

**Generated files** (do not edit):

- `build/` - Built theme output
- `vendor/` - Composer dependencies
- `node_modules/` - npm dependencies

## Git Hooks

`npm install` sets up a pre-commit hook with [Lefthook](https://lefthook.dev/). The hook checks:

1. Branch naming: `{type}/{scope}-{title}` (e.g., `feat/hero-block`)
2. Code changes include `CHANGELOG.md` entries under `[Unreleased]`
3. Build still works when `src/` changes
4. Staged files pass linters and schema validation

Skip a check with `LEFTHOOK_EXCLUDE=build git commit`, or all with `--no-verify`.

## Internationalization

Use the text domain `{{text_domain}}` for all user-facing strings:

**JavaScript:**

```javascript
__( 'Text', '{{text_domain}}' )
_x( 'Text with context', 'context', '{{text_domain}}' )
```

**PHP:**

```php
__( 'Text', '{{text_domain}}' )
_x( 'Text with context', 'context', '{{text_domain}}' )
```

## Coding Standards

- **CSS:** [BEM](https://bem.info/) naming (`block__element--modifier`)
- **JavaScript:** [Gutenberg Coding Guidelines](https://developer.wordpress.org/block-editor/contributors/code/coding-guidelines/)
- **PHP:** [WordPress Coding Standards](https://developer.wordpress.org/coding-standards/wordpress-coding-standards/)
- **Accessibility:** WCAG 2.2 AA

Run `npm run lint` to check standards automatically.

## Documentation

- **Architecture:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Build Process:** [docs/BUILD_PROCESS.md](docs/BUILD_PROCESS.md)
- **Testing:** [docs/TESTING.md](docs/TESTING.md)

---

**{{theme_name}}** v{{version}} | [GPL-2.0-or-later](https://www.gnu.org/licenses/gpl-2.0.html)
