# Block Theme Scaffold Tests

This directory houses all test suites for the block-theme-scaffold and generated themes.

## Test Structure

```
tests/
├── e2e/              # End-to-end tests (Playwright)
├── js/               # JavaScript unit tests (Vitest)
├── php/              # PHP unit tests (PHPUnit)
├── __mocks__/        # Shared mock utilities
├── fixtures/         # Shared test data
├── bootstrap.php     # PHPUnit bootstrap configuration
└── test-helper.js    # Shared test utilities
```

## Running Tests

### JavaScript Unit Tests (Vitest)

```bash
npm run test:unit        # Run all tests
npm run test:unit --watch    # Watch mode
npm run test:unit --coverage # With coverage report
```

### End-to-End Tests (Playwright)

Requires a running dev server:

```bash
npm run start                # Terminal 1: Start dev server
npm run env:start            # Terminal 2: Start WordPress env (optional)
npm run test:e2e             # Terminal 3: Run tests
npm run test:e2e --headed    # Run with browser visible
npm run test:e2e --debug     # Debug mode
```

### PHP Unit Tests (PHPUnit)

Requires WordPress tests library. Set up:

```bash
export WP_TESTS_DIR=/tmp/wordpress-tests-lib
export WP_CORE_DIR=/tmp/wordpress
bash bin/install-wp-tests.sh wordpress_test root '' localhost 6.4
```

Then run:

```bash
composer run test
```

## Test Coverage Requirements

- **JavaScript**: 70% minimum
- **PHP**: 70% minimum
- **E2E**: Critical user paths

## Writing Tests

### JavaScript Unit Test Example

```javascript
// tests/js/my-component.test.js
import { render, screen } from '@testing-library/react';
import MyComponent from '../../src/components/MyComponent';

describe( 'MyComponent', () => {
	it( 'renders correctly', () => {
		render( <MyComponent /> );
		expect( screen.getByText( 'Hello' ) ).toBeInTheDocument();
	} );
} );
```

### PHP Unit Test Example

```php
// tests/php/test-my-function.php
class Test_My_Function extends WP_UnitTestCase {
	public function test_my_function_returns_expected_value() {
		$result = my_theme_function( 'test' );
		$this->assertEquals( 'expected', $result );
	}
}
```

### Playwright E2E Test Example

```javascript
// tests/e2e/my-feature.spec.js
import { test, expect } from '@playwright/test';

test.describe( 'My Feature', () => {
	test( 'user can interact with feature', async ( { page } ) => {
		await page.goto( '/' );
		await page.click( 'button[aria-label="Open menu"]' );
		await expect( page.locator( '.menu' ) ).toBeVisible();
	} );
} );
```

## Fixtures & Test Data

Place test fixtures in `fixtures/` directory:

```
fixtures/
├── generation/   # Generation test data
│   ├── default.json
│   └── README.md
├── config.test.json
└── theme-config.example.json
```

## Mocks

Shared mocks are in `__mocks__/`:

- `fileMock.js` - Mock file imports
- `styleMock.js` - Mock CSS/SCSS imports
- Add more as needed

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [Playwright Documentation](https://playwright.dev/)
- [PHPUnit Documentation](https://phpunit.de/)
- [WordPress Testing Documentation](https://developer.wordpress.org/plugins/testing/)
