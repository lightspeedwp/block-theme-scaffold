# {{theme_name}} - Test Directory Structure

This directory contains all test files for the {{theme_name}} block theme, organized by test type.

## Directory Structure

```
tests/
├── js/                    # JavaScript unit tests (Vitest)
│   ├── example-{{kebab_case_theme_name}}.test.js.mustache
│   ├── theme.test.js      # Core theme tests
│   ├── editor.test.js     # Editor integration tests
│   └── wp-runner.test.js  # WordPress runner tests
├── e2e/                   # End-to-end tests (Playwright)
│   ├── example-{{kebab_case_theme_name}}.spec.js.mustache
│   ├── theme.spec.js      # Theme rendering tests
│   ├── accessibility.spec.js
│   └── ...
├── php/                   # PHP theme tests (if applicable)
│   └── ...
├── __mocks__/            # Mock implementations
│   └── ...
├── bootstrap.php.mustache # PHPUnit bootstrap configuration
└── README.md.mustache     # This file (template version)
```

## Test Types

### JavaScript Unit Tests (`tests/js/`)

**Purpose:** Test individual JavaScript functions, utilities, and React components in isolation using Vitest.

**Framework:** [Vitest](https://vitest.dev/)  
**Environment:** jsdom (browser-like DOM)  
**Test Files:** `*.test.js`  
**Configuration:** `vitest.config.mjs` in project root

**Key Files:**
- `example-{{kebab_case_theme_name}}.test.js.mustache` - Example test suite template
- `theme.test.js` - Core theme JavaScript tests
- `editor.test.js` - Block Editor integration tests
- `wp-runner.test.js` - WordPress environment runner tests

**Running Tests:**
```bash
npm run test:unit              # Run all unit tests once
npm run test:unit:watch       # Watch mode (re-run on changes)
npm run test:unit:coverage    # Generate coverage report
npm run test:unit:ui          # Interactive UI dashboard
```

**Coverage Requirements:**
- Branches: ≥70%
- Statements: ≥80%
- Functions: ≥80%
- Lines: ≥80%

### End-to-End Tests (`tests/e2e/`)

**Purpose:** Test the entire theme in a real WordPress environment using Playwright.

**Framework:** [Playwright](https://playwright.dev/) via `@wordpress/e2e-test-utils-playwright`  
**Environment:** Real WordPress (via wp-env)  
**Test Files:** `*.spec.js`  
**Configuration:** `playwright.config.js` in project root

**Key Files:**
- `example-{{kebab_case_theme_name}}.spec.js.mustache` - Example E2E test suite template
- `theme.spec.js` - Theme front-end rendering tests
- `accessibility.spec.js` - WCAG compliance tests
- Other `*.spec.js` files for specific features

**Running Tests:**
```bash
npm run env:start             # Start WordPress environment
npm run test:e2e              # Run all E2E tests
npm run test:e2e -- --debug   # Run with debug output
```

**Prerequisites:**
- WordPress environment must be running (`npm run env:start`)
- Database should be reset between test runs
- Tests run against actual WordPress installation

### PHP Tests (`tests/php/`)

**Purpose:** Test PHP theme functionality if applicable.

**Framework:** PHPUnit with Brain Monkey mocking  
**Configuration:** `phpunit.xml.dist`

**Running Tests:**
```bash
composer run test             # Run PHP tests
composer run lint             # WordPress Coding Standards
composer run phpstan          # Static analysis
```

## Mock Utilities (`tests/__mocks__/`)

Custom mock implementations for testing:

- WordPress function mocks
- Block registry mocks
- Editor state mocks
- Other theme-specific mocks

## Bootstrap Files

### `tests/bootstrap.php.mustache`
PHPUnit bootstrap configuration for PHP tests (if applicable).

## Writing Tests

### Naming Conventions

- **Unit tests:** Describe what is being tested
  - ✅ `theme-header.test.js`
  - ✅ `utility-functions.test.js`
  - ❌ `test.js` (too generic)
  - ❌ `helpers.test.js` (too broad)

- **E2E tests:** Describe the user workflow or feature
  - ✅ `homepage-renders.spec.js`
  - ✅ `navigation-keyboard-accessible.spec.js`
  - ❌ `test.spec.js` (too generic)
  - ❌ `feature.spec.js` (too broad)

- **Test Cases:** Use descriptive names
  - ✅ `should render header with navigation menu`
  - ✅ `should load stylesheets with correct status code`
  - ❌ `should work`
  - ❌ `test 1`

### Test Structure (Arrange-Act-Assert)

```javascript
test( 'should do something specific', async () => {
  // Arrange: Set up test data and environment
  const input = 'test value';

  // Act: Execute the code being tested
  const result = myFunction( input );

  // Assert: Verify the result
  expect( result ).toBe( 'expected value' );
} );
```

### Common Patterns

**Setup/Teardown:**
```javascript
describe( 'Feature', () => {
  beforeEach( () => {
    // Run before each test
    document.body.innerHTML = '';
  } );

  afterEach( () => {
    // Run after each test
    vi.clearAllMocks();
  } );
} );
```

**Mocking Functions:**
```javascript
import { vi } from 'vitest';

const mockFn = vi.fn();
mockFn.mockReturnValue( 'mocked' );
mockFn.mockImplementation( ( x ) => x * 2 );
```

**Testing DOM:**
```javascript
document.body.innerHTML = `<div id="test">Content</div>`;
const element = document.getElementById( 'test' );
expect( element.textContent ).toBe( 'Content' );
```

## Best Practices

1. **One assertion per test** (or logically related assertions)
   - Makes tests easier to understand and debug
   - Clearer failure messages

2. **Test behavior, not implementation**
   - Test what the code does, not how it does it
   - Makes refactoring easier

3. **Use descriptive test names**
   - Should read like documentation
   - Should explain what is being tested and expected result

4. **Keep tests isolated**
   - Don't depend on other tests running first
   - Each test should set up its own data

5. **Mock external dependencies**
   - API calls
   - WordPress functions
   - Browser APIs (when appropriate)

6. **Test edge cases**
   - Null/undefined values
   - Empty strings
   - Invalid input
   - Boundary conditions

7. **Avoid test duplication**
   - Use beforeEach/afterEach for setup
   - Use test.each for parameterized tests
   - Create test utilities for repeated patterns

## Debugging Tests

### Unit Tests

```bash
# Run with verbose output
npm run test:unit -- --reporter=verbose

# Run only failing tests
npm run test:unit -- --run --reporter=verbose

# Debug in browser
npm run test:unit:ui

# Run specific test file
npm run test:unit tests/js/theme.test.js
```

### E2E Tests

```bash
# Run with debug output
npm run test:e2e -- --debug

# Run specific test file
npm run test:e2e tests/e2e/theme.spec.js

# Run in headed mode (see browser)
npm run test:e2e -- --headed

# Generate trace file
npm run test:e2e -- --trace on
```

## Test Coverage

Generate coverage reports to see what code is tested:

```bash
# Generate coverage report
npm run test:unit:coverage

# View HTML report
open coverage/index.html

# View coverage in terminal
npm run test:unit:coverage -- --reporter=text-summary
```

Coverage thresholds are enforced in `vitest.config.mjs`. Adjust thresholds only if necessary.

## Continuous Integration

Tests run automatically on:
- Pull requests
- Commits to main/develop
- Manual workflow dispatch (if configured)

See `.github/workflows/` for CI configuration.

## Related Documentation

- [TESTING.md](../TESTING.md.mustache) - Comprehensive testing guide
- [INTEGRATION-CHECKLIST.md](../INTEGRATION-CHECKLIST.md.mustache) - Setup checklist
- [vitest.config.mjs](../../vitest.config.mjs) - Unit test configuration
- [playwright.config.js](../../playwright.config.js) - E2E test configuration
- [Vitest Docs](https://vitest.dev/)
- [Playwright Docs](https://playwright.dev/)
- [WordPress E2E Testing Utils](https://github.com/WordPress/gutenberg/tree/trunk/packages/e2e-test-utils-playwright)

## Questions?

Refer to the testing guides or project documentation. Update this README as needed for your theme.
