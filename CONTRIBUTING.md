---
file_type: documentation
title: Contributing Guidelines
description: Contribution guidelines for the Block Theme Scaffold repository
version: 1.0
last_updated: 2026-12-26
owners:
  - LightSpeed Team
tags:
  - contributing
  - guidelines
  - scaffold
  - block-themes
  - workflow
  - standards
---

# Contributing to Block Theme Scaffold

Thank you for your interest in contributing to the Block Theme Scaffold! This repository provides the tooling and templates for generating WordPress block themes. We welcome contributions to the scaffold, the theme template, and the agent tooling.

## 🚀 Quick Start (TL;DR)

1. **Fork & Clone:** Fork this repo and clone it locally
2. **Install:** `npm install` and optionally `npm run sync:agent-skills`
3. **Branch:** Create a branch with format `{type}/{scope}-{title}` (e.g., `feat/block-json-validation`)
4. **Code & Test:** Follow coding standards, run `npm run lint` and `npm test`
5. **Commit & Push:** Use clear commit messages with the LightSpeed conventions
6. **PR:** Open a pull request, link the issue, and provide testing instructions

For details, see the full guidelines below and the [Documentation Index](docs/README.md).

---

## Getting Started

### 1. Start with a GitHub Issue

- Select the correct [issue template](https://github.com/lightspeedwp/block-theme-scaffold/issues/new/choose) for your contribution type (bug, feature, documentation, etc.)
- Provide thorough details:
  - **For bugs:** reproduction steps, expected vs actual behavior, screenshots, error logs, environment details
  - **For features/enhancements:** describe the problem, proposed solution, examples, and impact
  - **For documentation:** explain what's unclear or what's missing
- Reference relevant docs or standards: [Coding Standards](./docs/CODING_STANDARDS.md), [Generator Documentation](./docs/GENERATE_THEME.md)
- Well-formed issues using the right template are automatically labelled and routed

### 2. Branching & Development

**Branch Naming Format:**

```
{type}/{scope}-{short-title}
```

**Examples:**
- `feat/theme-json-validation`
- `fix/mustache-escaping-issue`
- `docs/generator-setup-instructions`
- `chore/deps-2026-01`

**Allowed Prefixes:**
`feat/`, `fix/`, `docs/`, `chore/`, `build/`, `refactor/`, `test/`, `perf/`, `ci/`, `release/`, `hotfix/`, `design/`, `research/`

**Rules:**
- Always branch from `main` (or the working branch indicated in the issue)
- Use lowercase kebab-case for branch names
- Never commit directly to `main`, `develop` or `release/*` branches
- The pre-commit hook enforces this

### 3. Working on the Scaffold

The scaffold has three main areas:

| Area | Contents | Purpose |
| --- | --- | --- |
| `theme-template/` | The source of generated themes | Edit here for all theme-related files; contains mustache placeholders |
| `scripts/` | Generator & tooling | TypeScript scripts that generate themes and validate output |
| `.github/` | Agents, workflows & instructions | Agent tooling, automations, and development guidance |

**Key Rules:**

- **All theme files go in `theme-template/`** – the generator copies only this folder
- **Use mustache variables** – placeholders like `{{theme_slug}}`, `{{theme_name}}` are replaced during generation
- **Document unrendered paths** – add paths to `.mustacheignore` for files with conflicting template syntax (GitHub Actions, Gemini commands, vendored skills)
- **Never edit generated files** – the `output-theme/` directory is for testing only
- **Agent skills are vendored** – refresh with `npm run sync:agent-skills`, never edit directly

### 4. Coding Standards

- **PHP:** Follow [WordPress Coding Standards](https://developer.wordpress.org/coding-standards/wordpress-coding-standards/)
- **JavaScript:** Follow [Gutenberg Coding Guidelines](https://developer.wordpress.org/block-editor/contributors/code/coding-guidelines/)
- **CSS:** Use [BEM](https://bem.info/) methodology (`.block__element--modifier`)
- **Commits:** Use clear, descriptive messages with conventional commit format
- **TypeScript:** Use for all `scripts/` tooling; runs directly on Node 24.18+ with type stripping

### 5. Before Opening a Pull Request

**Run all checks:**

```bash
npm run lint       # JavaScript, CSS, package.json, schema files
npm test           # Jest test suite for scripts
npm run build      # Build the generator output
```

**Optional: Test theme generation:**

```bash
npm run agent:generate    # Interactive theme generation UI
# OR
node scripts/generate-theme.js --slug test-theme --name "Test Theme" --author "Your Name"
```

---

## Pull Requests

### Template

Use the [default PR template](https://github.com/lightspeedwp/block-theme-scaffold/blob/main/.github/PULL_REQUEST_TEMPLATE.md) with:

- **Clear title** describing what changed (e.g., "Add mustache validation for schema files")
- **Description** of the change and why it matters
- **Link to the issue** using GitHub's "Linked issues" section
- **Testing instructions** (especially for generator or template changes)
- **Any breaking changes** clearly documented

### Linking Issues

Use closing keywords for work-items and features:
- `Closes #123` – for bug fixes, features, and tasks
- `Relates to #456` – for dependencies or references

**Never close epics or parent issues with a PR** – they track higher-level work and should close only when all child issues are complete.

### PR Guidelines

- Keep PRs focused on a single feature or bug fix
- Include all relevant test updates
- Update documentation if needed
- Ensure all checks pass before requesting review
- Link to any generated examples or test results
- For template changes, include before/after examples

---

## Testing

### Unit Tests (Scripts & Tooling)

```bash
npm test                    # Run all Jest tests
npm test -- --watch        # Watch mode for development
npm test -- --coverage     # Coverage report (80% enforced)
```

**Coverage Requirements:**
- Scripts: 80% minimum coverage enforced
- Tests live in `scripts/__tests__/`

### Theme Generation Tests

```bash
# Generate a test theme
npm run agent:generate

# OR command-line generation
node scripts/generate-theme.js \
  --slug test-theme \
  --name "Test Theme" \
  --author "Your Name" \
  --author_uri "https://example.com" \
  --theme_uri "https://example.com/test-theme"

# Verify the output
cd output-theme/test-theme
npm install && composer install && npm run build
npm test  # Run the generated theme's tests
```

---

## Standards & Best Practices

### Theme Template Mustache Variables

Common placeholders (see [GENERATE_THEME.md](docs/GENERATE_THEME.md) for complete list):

| Variable | Usage | Example |
| --- | --- | --- |
| `{{theme_slug}}` | Theme folder name & text domain | `my-theme`, `my_theme` (PHP) |
| `{{theme_name}}` | Theme display name | `My Theme` |
| `{{author}}` | Author name | `Your Name` |
| `{{author_uri}}` | Author website | `https://example.com` |
| `{{theme_uri}}` | Theme homepage | `https://example.com/my-theme` |
| `{{description}}` | Short description | `A beautiful block theme` |
| `{{license}}` | License type | `GPL-3.0-or-later` |

### Documentation

- **Functions & Classes:** JSDoc for JavaScript, PHPDoc for PHP
- **Complex Logic:** Inline comments explaining the "why"
- **Template Changes:** Document in [GENERATE_THEME.md](docs/GENERATE_THEME.md)
- **Breaking Changes:** Clearly document what changed and migration steps

### Security

- Sanitize and validate all theme generation inputs
- Never allow arbitrary PHP execution through template variables
- Escape all theme output strings
- Follow WordPress security best practices in generated templates

---

## Development Setup

### Prerequisites

- Node.js 24.18+ (for type-stripped TypeScript)
- npm 10+
- Git

### Quick Setup

```bash
git clone https://github.com/lightspeedwp/block-theme-scaffold.git
cd block-theme-scaffold
npm install
npm run sync:agent-skills  # Optional: sync vendored WordPress skills
```

### Common Commands

| Command | Purpose |
| --- | --- |
| `npm run lint` | Lint all code (JS, CSS, JSON, schema) |
| `npm test` | Run Jest unit tests |
| `npm test:agent-skills` | Test agent skill syncing |
| `npm run build` | Build theme template for distribution |
| `npm run agent:generate` | Interactive theme generation UI |
| `npm run sync:agent-skills` | Refresh vendored WordPress skills |

---

## Repository Structure

```
block-theme-scaffold/
├── theme-template/           # 👈 Edit theme files here
│   ├── functions.php
│   ├── theme.json
│   ├── inc/, parts/, patterns/, templates/
│   ├── tests/
│   ├── .mustacheignore
│   ├── CONTRIBUTING.md       # Template-specific guidelines
│   └── README.md
├── scripts/                  # Generator & tooling (TypeScript)
│   ├── generate-theme.js
│   ├── sync-agent-skills.ts
│   ├── __tests__/
│   └── agent-skills.json
├── .github/
│   ├── agents/               # Agent specs and implementations
│   ├── workflows/            # CI/CD automation
│   └── instructions/         # Agent & contributor guidance
├── docs/
│   ├── GENERATE_THEME.md
│   ├── CODING_STANDARDS.md
│   └── README.md
├── tests/                    # Fixtures for tooling tests
├── CHANGELOG.md
└── README.md
```

---

## Review & Merge

- PRs are reviewed by maintainers and may be reviewed by agents (Copilot, Claude)
- Respond to feedback and make requested changes
- Only maintainers can approve and merge PRs
- All CI checks must pass before merging
- Once approved, the PR is merged into the working branch (usually `main`)

---

## Additional Guidelines

### VS Code Setup

Ensure you have:
- Recommended extensions from `.vscode/extensions.json`
- Workspace settings from `.vscode/settings.json` (includes ESLint, Prettier, WordPress snippets)
- Format-on-save enabled

### Automation & Labels

- Ensure your issue/PR complies with org automation governance
- Use correct labels and issue types (automatically applied by templates)
- For governance updates, add entries to `GOVERNANCE_REVISION_LOG.md`

### Changelog

Add an entry under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) for:
- New generator features
- Bug fixes in tooling or templates
- Changes to theme template defaults
- Schema updates or breaking changes

Format: [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/)

**Example:**
```markdown
## [Unreleased]

### Added
- New `{{custom_font_url}}` placeholder for theme fonts

### Fixed
- Mustache escaping for GitHub Actions workflows

### Changed
- Updated block.json validation schema
```

---

## Security

If you discover a security vulnerability, please email `security@lightspeedwp.com` instead of using the issue tracker.

---

## License

By contributing to this project, you agree that your contributions will be licensed under the GPL-3.0-or-later license. See [LICENSE](LICENSE).

---

## References

- [LightSpeed Contributing Guidelines](https://github.com/lightspeedwp/.github/blob/develop/CONTRIBUTING.md)
- [Generator Documentation](docs/GENERATE_THEME.md)
- [Coding Standards](docs/CODING_STANDARDS.md)
- [Theme Template CONTRIBUTING.md](theme-template/CONTRIBUTING.md)
- [CHANGELOG.md](CHANGELOG.md)

---

Maintained with ❤️ by the LightSpeed Team

Thank you for helping improve the Block Theme Scaffold! 🎉
