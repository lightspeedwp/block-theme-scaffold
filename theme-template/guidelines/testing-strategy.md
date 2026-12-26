# Testing Strategy

{{theme_name}} uses testing to ensure blocks, templates and patterns render correctly and are accessible. Run tests before commit, and before each release.

## Test Layers

| Layer | Tool | Location | Covers | Speed |
| --- | --- | --- | --- | --- |
| **JavaScript unit** | Vitest, Testing Library | `test/unit/` | Custom components and utilities in isolation | Fast |
| **End-to-end** | Playwright, wp-env | `test/e2e/` | Blocks, templates and patterns in a real WordPress | Slower |
| **Static** | ESLint, Stylelint | Via `npm run lint` | Code standards and schema validation | Instant |
| **Accessibility** | axe-core (in e2e) | `test/e2e/accessibility.spec.js` | WCAG 2.2 AA compliance, keyboard, screen reader output | With e2e |

## Running Tests

```bash
# JavaScript unit tests
npm run test:unit

# JavaScript unit tests in watch mode
npm run test:unit -- --watch

# Generate coverage report
npm run test:unit -- --coverage

# End-to-end tests (requires wp-env running)
npm run env:start
npm run test:e2e

# Run only accessibility tests
npm run test:e2e -- test/e2e/accessibility.spec.js

# Linting and static analysis
npm run lint
```

## Coverage Standards

### JavaScript

- Minimum 80% statement coverage for files in `src/`.
- Minimum 70% branch coverage (the hardest threshold; focus on important branches).
- Minimum 80% function coverage.
- Run `npm run test:unit -- --coverage` to see the report. The CI workflow enforces these thresholds.

### End-to-End

- Templates in `parts/` and patterns in `patterns/` should have e2e tests that verify they render on the front end.
- Custom blocks (if any in `src/blocks/`) should have tests that insert them and verify rendering.
- Key user journeys (home page load, post navigation, search results) should be tested at desktop and mobile sizes.

## What to Test

For each change, write tests that cover:

- **Expected behaviour**: the happy path and common edge cases.
- **Empty or missing content**: what happens when a template references posts or custom fields that don't exist?
- **Responsive design**: does the layout work at mobile, tablet and desktop?
- **Keyboard and screen reader**: for custom blocks or patterns with interactive elements, test navigation and announcements.
- **Accessibility**: color contrast, heading structure, focus management (see `guidelines/accessibility-checklist.md`).

## Writing Tests

### JavaScript Tests

```javascript
// Good: test behaviour, not implementation
it('displays post title in the query loop result', () => {
  render(<PostCard post={{ title: 'Hello World' }} />);
  expect(screen.getByRole('heading', { name: /Hello World/ })).toBeInTheDocument();
});

// Avoid: testing internal state or implementation details
it('sets state.title to "Hello World"', () => {
  // Don't assert on internal state; assert on what the user sees
});
```

**Testing Library queries**, in order of preference:
1. `getByRole()` — query by ARIA role (button, link, heading, etc.).
2. `getByLabelText()` — query form fields by their label.
3. `getByText()` — query by text content.
4. `getByTestId()` — query by data-testid as a last resort.

**Avoid:**
- Querying by CSS class name (too implementation-specific).
- Mocking or testing internal component state.

### End-to-End Tests

```javascript
// Good: test the user's journey, not CSS
it('loads the home page and displays featured posts', async () => {
  await page.goto( wp.e2e.baseUrl );
  
  // Wait for posts to load
  const posts = await page.$$( '[data-testid="post-card"]' );
  expect( posts.length ).toBeGreaterThan( 0 );
});

// Good: test responsive layout
it('displays navigation menu as a drawer on mobile', async () => {
  // Set mobile viewport
  await page.setViewportSize( { width: 375, height: 812 } );
  await page.goto( wp.e2e.baseUrl );
  
  // Check drawer is hidden initially
  const drawer = await page.$( '.site-nav__drawer' );
  expect( await drawer.isHidden() ).toBe( true );
  
  // Open drawer
  await page.click( '.site-nav__toggle' );
  expect( await drawer.isVisible() ).toBe( true );
});
```

Each test:
- Sets up its own test data (or uses fixtures).
- Cleans up after itself (deletes posts, users, etc. it created).
- Runs independently and can run in any order.
- Does not rely on other tests or shared state.

## Test Organization

```
test/
├── unit/
│   ├── components/
│   │   ├── PostCard.spec.jsx
│   │   └── SearchForm.spec.jsx
│   └── utils/
│       └── format-date.spec.js
├── e2e/
│   ├── home.spec.js
│   ├── single-post.spec.js
│   ├── archive.spec.js
│   └── accessibility.spec.js
└── fixtures/
    ├── posts.json
    └── categories.json
```

Keep tests next to the code they test, in the same style as existing tests. If you are unsure, follow the pattern in the most similar file.

## Accessibility Testing

The end-to-end suite includes an accessibility test (`test/e2e/accessibility.spec.js`) that runs axe-core against the homepage, a single post, and archives at mobile, tablet and desktop widths. Automated checks find ~30% of accessibility issues; go through `guidelines/accessibility-checklist.md` for every template or pattern change.

## Skipped and Broken Tests

A test that fails for a reason outside the change—a flaky environment, a missing fixture, a timing issue—is reported with the reason, not skipped or deleted. File an issue to track it.

## CI and Pre-Commit

- The pre-commit hook runs `npm run lint`; fix any failures before committing.
- The CI workflow (`npm run test:unit` and `npm run test:e2e`) runs on every push and PR.
- E2E tests run before a release to ensure templates and patterns render correctly in a real WordPress.

## Common Testing Scenarios

### Testing a Template with Dynamic Content

```javascript
// test/e2e/single-post.spec.js

it('renders a single post with title, featured image and content', async () => {
  // Create a post with featured image
  const postId = await wp.createPost( {
    title: 'Test Post',
    content: 'This is test content',
    featured_media: await wp.createAttachment( 'test-image.jpg' ),
  } );

  // Visit the post
  await page.goto( `${ wp.e2e.baseUrl }/?p=${ postId }` );

  // Verify template elements are rendered
  expect( screen.getByRole( 'heading', { name: /Test Post/ } ) ).toBeInTheDocument();
  expect( screen.getByRole( 'img', { name: /featured image/i } ) ).toBeInTheDocument();
  expect( screen.getByText( /This is test content/ ) ).toBeInTheDocument();

  // Clean up
  await wp.deletePost( postId );
});
```

### Testing a Pattern with Query Loop

```javascript
// test/e2e/archive.spec.js

it('renders the archive template with posts in a query loop', async () => {
  // Create multiple posts
  const posts = await Promise.all(
    [ 'Post 1', 'Post 2', 'Post 3' ].map( title => wp.createPost( { title } ) )
  );

  // Visit the blog archive
  await page.goto( `${ wp.e2e.baseUrl }/blog/` );

  // Verify query loop renders all posts
  for ( const post of posts ) {
    expect( screen.getByText( post.title ) ).toBeInTheDocument();
  }

  // Clean up
  for ( const post of posts ) {
    await wp.deletePost( post.id );
  }
});
```

## Resources

- [Vitest docs](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)
- [Playwright docs](https://playwright.dev/)
- [axe-core accessibility rules](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md)
- [WordPress block theme testing patterns](https://developer.wordpress.org/themes/block-themes/)
