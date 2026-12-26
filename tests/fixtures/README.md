# Test Fixtures

This directory contains test data and fixtures shared across all test suites.

## Organization

```
fixtures/
├── generation/           # Test data for theme generation
│   ├── default.json      # Default theme generation config
│   ├── ls-test-theme.json  # LightSpeed test theme config
│   └── tour-operator.json  # Tour operator theme variant
├── config.test.json      # Test configuration example
└── theme-config.example.json  # Theme config template
```

## Usage

### In Vitest Tests

```javascript
import defaultThemeConfig from '../fixtures/generation/default.json';

describe( 'Theme Generation', () => {
	it( 'generates theme with default config', async () => {
		const result = await generateTheme( defaultThemeConfig );
		expect( result.slug ).toBe( 'default-theme' );
	} );
} );
```

### In PHPUnit Tests

```php
class Test_Theme_Setup extends WP_UnitTestCase {
	public function test_theme_loads_with_config() {
		$config = json_decode( 
			file_get_contents( __DIR__ . '/../fixtures/config.test.json' ),
			true
		);
		// Use $config in test
	}
}
```

## Adding Fixtures

When adding new test fixtures:

1. Place JSON in the appropriate subdirectory
2. Keep fixture files small and focused
3. Document the fixture's purpose in this README
4. Use meaningful names (e.g., `theme-with-custom-blocks.json`)

## Fixture Guidelines

- **Validation**: All JSON must be valid and validate against schema
- **Minimal**: Include only necessary data for the test
- **Documented**: Add comments if the fixture structure is non-obvious
- **Reusable**: Create fixtures other tests might use
