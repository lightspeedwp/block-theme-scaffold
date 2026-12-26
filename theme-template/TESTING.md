# Testing Guide - {{theme_name}}

This guide covers all testing configurations for {{theme_name}}.

## Quick Start

### PHP Tests

```bash
# Install dependencies
composer install

# Run all PHP tests and linting
composer run lint      # Code standards
composer run phpstan   # Static analysis
composer run test      # Unit tests
```

### JavaScript Tests

```bash
# Install dependencies
npm install

# Run all JS linting and tests
npm run lint           # Lint JS, CSS, block.json
npm run test:unit      # Vitest unit tests
npm run test:e2e       # Playwright E2E tests (requires wp-env)
```

## PHP Testing

### PHPUnit (Unit Tests)

Located in `tests/php/`, unit tests run **without WordPress**.

**Key Features:**
- Uses **Brain Monkey** for function mocking
- Tests pure functions and classes
- Bootstrap file loads theme and scans hooks

**Run:**
```bash
composer run test

# Specific file
phpunit tests/php/ThemeSetupTest.php

# With coverage
phpunit --coverage-html coverage/
```

**Write a Test:**
```php
<?php
namespace {{theme_slug|pascalCase}}\Tests;

class MyFeatureTest extends TestCase {
  public function test_feature_works() {
    // Brain Monkey stubs WordPress functions
    Functions\when('get_option')->justReturn('value');
    
    // Call function
    $result = {{theme_slug|snakeCase}}_my_feature();
    
    // Assert
    $this->assertSame('expected', $result);
  }
}
```

### PHPStan (Static Analysis)

Located in `phpstan.neon`, checks PHP code for type errors.

**Run:**
```bash
composer run phpstan

# Check a file
phpstan analyse inc/my-class.php
```

**Bootstrap:** `tests/php/bootstrap.php` loads your theme code with Brain Monkey.

### PHPCS (Code Standards)

Located in `phpcs.xml`, enforces WordPress Coding Standards.

**Run:**
```bash
composer run lint      # Check all PHP files
composer run lint:fix  # Automatically fix issues
```

## JavaScript Testing

### Vitest (Unit Tests)

JavaScript components and utilities tested with Vitest.

**Run:**
```bash
npm run test:unit

# Watch mode
npm run test:unit -- --watch

# Coverage
npm run test:unit -- --coverage
```

### Playwright (E2E Tests)

Browser tests against WordPress running in wp-env.

**Start WordPress:**
```bash
npm run env:start
```

**Run tests** (new terminal):
```bash
npm run test:e2e

# Headed (see browser)
npm run test:e2e -- --headed

# Debug
npx playwright test --debug
```

**Write a Test:**
```javascript
import { test, expect } from '@playwright/test';

test('theme renders correctly', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/themes/);
});
```

## Configuration Files

### Composer

**File:** `composer.json`
- Defines PHP dependencies (PHPUnit, PHPStan, PHPCS)
- Declares development scripts
- Specifies Composer plugins

### PHPUnit

**File:** `phpunit.xml`
- Bootstrap file: `tests/php/bootstrap.php`
- Test directory: `tests/php/`
- Scans `functions.php` and `inc/` for coverage

**Bootstrap** (`tests/php/bootstrap.php`):
- Loads Composer autoloader
- Sets up Brain Monkey
- Loads theme functions.php
- Scans hooks with regex and stores in globals

### PHPStan

**File:** `phpstan.neon`
- **Level:** 6 (strict)
- **Includes:** WordPress extension (szepeviktor/phpstan-wordpress)
- **Paths:** functions.php, inc/, patterns/

### Playwright

**File:** `playwright.config.js`
- **Test directory:** `tests/e2e/`
- **Base URL:** http://localhost:8888 (wp-env default)
- **Extends:** `@wordpress/scripts/config/playwright.config.js`

## Test File Conventions

### PHP Unit Tests

**Location:** `tests/php/`
**Naming:** `*Test.php` (e.g., `ThemeSetupTest.php`)
**Base class:** `TestCase` (extends Yoast PHPUnit Polyfills)

**Always:**
- Extend `TestCase`
- Use `Brain\Monkey\Functions` for stubs
- Use `Brain\Monkey\Filters` for filter mocking
- Call `Functions\expect()` before assertions

### JavaScript Unit Tests

**Location:** `tests/unit/`
**Naming:** `*.test.js` or `*.spec.js`
**Framework:** Vitest + Testing Library

### E2E Tests

**Location:** `tests/e2e/`
**Naming:** `*.spec.js`
**Framework:** Playwright
**Global setup:** Runs before all tests, creates login session

## Pre-Commit Checklist

Before committing PHP or theme changes:

```bash
✓ composer run lint
✓ composer run phpstan
✓ composer run test
```

Before committing JS changes:

```bash
✓ npm run lint
✓ npm run test:unit
```

Before deploying:

```bash
✓ npm run env:start
✓ npm run test:e2e
```

## Troubleshooting

### PHPUnit: "Call to undefined function..."
→ Check if `bootstrap.php` correctly loads the function.
→ Verify `Brain\Monkey\setUp()` is called in `set_up()`.

### PHPStan: "Undefined class..."
→ Add import at top of file: `use {{namespace}}\classes\YourClass;`

### Playwright: "Timeout waiting for navigation"
→ Increase timeout: `page.waitForNavigation({ timeout: 10000 })`
→ Add waits for specific elements: `page.waitForSelector('.loaded')`

### wp-env: "Port already in use"
→ Run `npm run env:stop && npm run env:start`

## Mustache Values Reference

| Variable | Example |
|----------|---------|
| `{{theme_name}}` | My Custom Theme |
| `{{theme_slug}}` | my-custom-theme |
| `{{theme_slug|snakeCase}}` | my_custom_theme |
| `{{theme_slug|pascalCase}}` | MyCustomTheme |
| `{{theme_slug|upper}}` | MY-CUSTOM-THEME |
| `{{content_width_num}}` | 640 |
| `{{excerpt_length}}` | 55 |
| `{{archive_excerpt_length}}` | 25 |
| `{{excerpt_more}}` | ... |

## Resources

- [PHPUnit Docs](https://phpunit.de/)
- [Brain Monkey Docs](https://giuseppe-mazzapica.gitbook.io/brain-monkey/)
- [PHPStan Docs](https://phpstan.org/)
- [Playwright Docs](https://playwright.dev/)
- [WordPress Coding Standards](https://developer.wordpress.org/coding-standards/)
- [@wordpress/scripts](https://github.com/WordPress/gutenberg/tree/trunk/packages/scripts)
