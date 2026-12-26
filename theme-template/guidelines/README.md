# {{theme_name}} Guidelines

This folder contains coding, design, and contribution guidelines for {{theme_name}}. Everyone working on the theme—developers and AI agents alike—should follow these guidelines to maintain consistency, accessibility and quality.

## Contents

| Guide | Covers |
| --- | --- |
| [CSS architecture](css-architecture.md) | Where styles live, BEM class names, theme.json presets, responsive design |
| [Accessibility checklist](accessibility-checklist.md) | WCAG 2.2 AA compliance for keyboard, color, text, forms, headings, links and navigation |
| [Testing strategy](testing-strategy.md) | Unit tests, end-to-end tests, accessibility checks, and testing patterns |

## Quick Start

- **Making changes?** Run `npm run lint` and `npm test` before committing.
- **Need to test?** See `testing-strategy.md` for how to run Vitest and Playwright.
- **Adding a new block or pattern?** Check `accessibility-checklist.md` before you finish.
- **Styling something?** See `css-architecture.md` for where code goes and how to name classes.

## Standards

### Accessibility

Block themes must be accessible. {{theme_name}} targets [WCAG 2.2 level AA](https://www.w3.org/TR/WCAG22/) in the editor and on the front end.

- See `accessibility-checklist.md` for WCAG 2.2 AA requirements and testing procedures.
- Run automated accessibility tests: `npm run test:e2e -- test/e2e/accessibility.spec.js`.
- Manual testing with keyboard and screen reader is required; automated tools find ~30% of issues.

### Styling

Prefer `theme.json` for all styling and design decisions:

- Global colors, typography, spacing and breakpoints in `theme.json`.
- Block styles and variations as `theme.json` style definitions.
- Custom CSS only when theme.json cannot express the design; keep it minimal and scoped.

See `css-architecture.md` for custom CSS guidelines, BEM naming and file organization.

### Testing

All changes must have tests:

- **Unit tests** (`npm run test:unit`): test utilities, hooks and components in isolation.
- **End-to-end tests** (`npm run test:e2e`): test templates and patterns in a real WordPress.
- **Accessibility tests** (part of e2e): test WCAG 2.2 AA compliance across viewport sizes.

See `testing-strategy.md` for coverage requirements, what to test, and how to write tests.

## See Also

- [DEVELOPMENT.md](../DEVELOPMENT.md) — Development setup and workflows
- [AGENTS.md](../AGENTS.md) — Agent instructions and coding rules
- [CHANGELOG.md](../CHANGELOG.md) — Version history and changes
