# Development Guide

This guide covers local development setup and workflows for the block-theme-scaffold.

## Prerequisites

- **Node.js:** 24.x or later
- **npm:** 10.x or later
- **Git:** For version control

## Local Setup

### 1. Clone and Install

```bash
git clone https://github.com/lightspeedwp/block-theme-scaffold.git
cd block-theme-scaffold
npm install
```

### 2. Create a Local Claude Settings Override

```bash
cp .claude/settings.local.json.example .claude/settings.local.json
```

Edit `.claude/settings.local.json` to customize Claude Code settings for your machine.

## Common Tasks

### Generate a Theme

To create a new theme from the scaffold:

```bash
npm run generate:theme -- --config my-theme-config.json
```

Or interactively:

```bash
npm run generate:theme
```

See `theme-template/` for the template structure.

### Linting and Testing

```bash
# Lint JavaScript, CSS, and configuration files
npm run lint

# Format code with Prettier
npm run format

# Run all tests
npm test
```

## Workflow

### Creating a Feature

1. **Create a branch:**
   ```bash
   git checkout develop
   git pull
   git checkout -b feat/my-feature
   ```

2. **Make changes** to `theme-template/` or scaffold tooling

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
| `theme-template/` | Template for generated themes |
| `scripts/` | Node.js generator tooling |
| `docs/` | Documentation |
| `.claude/` | Claude Code configuration |
| `.github/` | GitHub workflows and configuration |
| `tests/` | Tests for the scaffold itself |

## Documentation

- [CONTRIBUTING.md](./CONTRIBUTING.md) — Contribution guidelines
- [AGENTS.md](./AGENTS.md) — Agent rules and coding standards
- [.claude/README.md](./.claude/README.md) — Claude Code setup
- [docs/](./docs/) — Detailed guides and architecture

## CI/CD

GitHub Actions workflows run automatically on pull requests:

- **Linting:** JavaScript, CSS, Markdown
- **Tests:** Verify theme generation works
- **Build:** Verify built assets are correct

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

## Getting Help

- **Issues:** Use templates from [lightspeedwp/.github](https://github.com/lightspeedwp/.github/tree/develop/.github/ISSUE_TEMPLATE)
- **Documentation:** See [docs/](./docs/)
- **Agent instructions:** See [AGENTS.md](./AGENTS.md) and [.claude/README.md](./.claude/README.md)
