# Development Guide for {{theme_name}}

This guide covers local development setup and workflows for {{theme_name}}.

## Prerequisites

- **Node.js:** 24.x or later
- **npm:** 10.x or later
- **Git:** For version control

## Local Setup

### 1. Clone and Install

```bash
git clone <repository-url>
cd <repository-name>
npm install
```

### 2. Create a Local Claude Settings Override

```bash
cp .claude/settings.local.json.example .claude/settings.local.json
```

Edit `.claude/settings.local.json` to customize Claude Code settings for your machine.

## Common Tasks

### Linting and Formatting

```bash
# Lint JavaScript, CSS, and configuration files
npm run lint

# Format code with Prettier
npm run format
```

### Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch
```

### Building

```bash
# Watch mode (development)
npm run start

# Build once (production)
npm run build
```

## Workflow

### Creating a Feature

1. **Create a branch:**
   ```bash
   git checkout develop
   git pull
   git checkout -b feat/my-feature
   ```

2. **Make changes** to theme files, patterns, or styles

3. **Validate your code:**
   ```bash
   npm run lint
   npm test
   ```

4. **Add a changelog entry:**
   Edit `CHANGELOG.md` under `## [Unreleased]`:
   ```markdown
   ### Added
   - Description of the new feature
   ```

5. **Commit and push:**
   ```bash
   git add .
   git commit -m "feat: description of change"
   git push origin feat/my-feature
   ```

6. **Open a pull request:**
   - Base branch: `develop`
   - Use the PR template from [lightspeedwp/.github](https://github.com/lightspeedwp/.github/tree/develop/.github/PULL_REQUEST_TEMPLATE)

### Fixing a Bug

Same as features, but use `fix/` prefix:

```bash
git checkout -b fix/bug-description
```

## Project Structure

| Path | Purpose |
| --- | --- |
| `theme.json` | Block theme configuration, settings, styles |
| `templates/` | Theme templates |
| `parts/` | Template parts (header, footer, etc.) |
| `patterns/` | Reusable block patterns |
| `src/` | JavaScript/TypeScript source files |
| `styles/` | CSS/SCSS global styles |
| `inc/` | PHP custom functionality (optional) |
| `languages/` | Translation files |
| `guidelines/` | Coding, testing, and accessibility guidelines |
| `.claude/` | Claude Code configuration |
| `.github/` | GitHub workflows and configuration |

## Block Theme Development

This theme uses WordPress block theme conventions:

- **theme.json** — Global settings and styles (preferred over custom CSS)
- **Templates** — Full-page and singular post/page templates
- **Template Parts** — Reusable page sections (header, footer, sidebar, etc.)
- **Patterns** — Starter layouts and block patterns
- **Block components** — Use `@wordpress/components` for custom blocks

## Styling

Prefer `theme.json` for all styling:

- **Global colors** — Define in `theme.json` settings
- **Typography** — Set up in `theme.json` settings
- **Spacing** — Use `theme.json` for padding/margins
- **Custom CSS** — Only when absolutely necessary; keep it minimal

For custom CSS, use BEM naming in `styles/` files. See `guidelines/css-architecture.md`.

## Documentation

- [CONTRIBUTING.md](./CONTRIBUTING.md) — Contribution guidelines
- [AGENTS.md](./AGENTS.md) — Agent instructions and coding rules
- [.claude/README.md](./.claude/README.md) — Claude Code setup
- `guidelines/` — Accessibility, CSS, testing, and prompt guidelines
- `docs/` — Detailed guides (if present)

## CI/CD

GitHub Actions workflows run automatically on pull requests:

- **Linting:** JavaScript, CSS, Markdown, theme.json validation
- **Tests:** Verify theme builds and validates correctly

All checks must pass before merging to `develop`.

## Troubleshooting

### Linting fails

Run the formatter:
```bash
npm run format
npm run lint:fix
```

### Tests fail

Check test output for details. Common issues:

- **Node.js version:** Ensure Node 24+ is installed
- **Dependencies:** Run `npm install`
- **theme.json:** Ensure it's valid JSON (check syntax)

## Getting Help

- **Issues:** Use templates from [lightspeedwp/.github](https://github.com/lightspeedwp/.github/tree/develop/.github/ISSUE_TEMPLATE)
- **Documentation:** See `guidelines/` and `docs/`
- **Agent instructions:** See [AGENTS.md](./AGENTS.md) and [.claude/README.md](./.claude/README.md)
- **WordPress Docs:** [developer.wordpress.org](https://developer.wordpress.org/block-editor/)
