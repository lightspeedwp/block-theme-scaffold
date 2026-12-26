---
title: Contributing to {{theme_name}}
description: Guidelines for contributing to this WordPress block theme
version: 1.0
---

# Contributing to {{theme_name}}

Thank you for your interest in contributing to {{theme_name}}! This is a WordPress block theme generated from [lightspeedwp/block-theme-scaffold](https://github.com/lightspeedwp/block-theme-scaffold).

## Code of Conduct

This project adheres to the [LightSpeed Code of Conduct](https://github.com/lightspeedwp/.github/blob/develop/CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

---

## 🚀 Quick Start

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd <repository-name>
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Read the guides:**
   - [DEVELOPMENT.md](./DEVELOPMENT.md) — Setup and workflow
   - [AGENTS.md](./AGENTS.md) — Agent instructions and standards
   - [guidelines/](./guidelines/) — Accessibility, CSS architecture, testing

4. **Create a branch:**
   ```bash
   git checkout -b feat/my-feature
   ```

5. **Make changes, test, and submit a PR**

---

## Getting Started

### 1. Start with an Issue

- Use the [issue templates](https://github.com/lightspeedwp/.github/issues/new/choose) from the LightSpeed organisation
- Provide clear details: reproduction steps, expected behavior, actual behavior
- Reference relevant standards and documentation

### 2. Development Setup

**Prerequisites:**
- Node.js 20+
- npm 10+

**Installation:**
```bash
git clone <repository-url>
cd <repository-name>
npm install
npm start  # Watch mode for development
```

**Verify setup:**
```bash
npm run lint
npm test
```

### 3. Branching Strategy

**Format:** `{type}/{scope}-{title}`

**Examples:**
- `feat/dark-mode-support`
- `fix/theme-json-validation`
- `docs/setup-instructions`

**Allowed types:** `feat`, `fix`, `chore`, `docs`, `test`, `refactor`, `perf`

**Rules:**
- Always branch from `develop` or `main`
- Use lowercase kebab-case
- Never commit directly to `main`, `develop`, or `release/*` branches

### 4. Coding Standards

- **PHP:** [WordPress Coding Standards](https://developer.wordpress.org/coding-standards/)
- **JavaScript:** [Gutenberg Coding Guidelines](https://developer.wordpress.org/block-editor/contributors/code/coding-guidelines/)
- **CSS:** [BEM](https://bem.info/) methodology (`.block__element--modifier`)
- **Block Development:** Prefer `theme.json` and block components over custom CSS
- **Accessibility:** WCAG 2.2 AA compliance
- **Translation:** Use `{{text_domain}}` text domain for all user-facing strings

---

## Before You Contribute

1. **Read the agent instructions:**
   See [AGENTS.md](./AGENTS.md) and [.claude/README.md](./.claude/README.md) for coding standards and agent rules that all contributions must follow.

2. **Follow the branching strategy** (see above)

3. **Add changelog entries:**
   - Every code change needs a `CHANGELOG.md` entry in [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/) format
   - Add entries under `## [Unreleased]`
   - Format: Added, Changed, Deprecated, Removed, Fixed, Security

   **Example:**
   ```markdown
   ## [Unreleased]

   ### Added
   - New dark mode style variation

   ### Fixed
   - Theme JSON validation for custom gradients
   ```

---

## Testing Your Changes

Before submitting a pull request:

```bash
npm run lint       # Lint JavaScript, CSS, and configuration files
npm run build      # Build the theme
npm test           # Run all tests (Jest, Playwright, PHP)
```

**Run specific tests:**
```bash
npm run test:unit        # Unit tests only
npm run test:e2e         # End-to-end tests only
composer run test        # PHPUnit tests
```

**Coverage requirements:**
- Maintain existing test coverage levels
- Add tests for new features
- Document any untested changes

---

## Pull Requests

### Before Opening a PR

✅ Run all linters and tests  
✅ Add or update changelog entries  
✅ Document any breaking changes  
✅ Ensure branch name follows convention  
✅ Link related issues  

### PR Template

This repository uses **LightSpeed organisation PR templates:**
- [PR Templates](https://github.com/lightspeedwp/.github/tree/develop/.github/PULL_REQUEST_TEMPLATE)
- Do not add local templates; use the org templates

### Submitting a PR

1. Push your branch to GitHub
2. Open a pull request against `develop` or the working branch
3. Use the appropriate PR template from lightspeedwp/.github
4. Link any related issues using `Closes #123` or `Relates to #456`
5. Provide testing instructions for reviewers
6. Ensure all CI checks pass
7. Request review from maintainers

### PR Guidelines

- Keep PRs focused on a single feature or bug fix
- Include all relevant test updates
- Update documentation if behavior changed
- Provide before/after examples if visual
- For template changes, show generated output

---

## Repository Structure

```
{{theme_slug}}/
├── functions.php          # Theme bootstrap
├── theme.json             # Theme settings and styles
├── style.css              # Stylesheet header
├── inc/                   # PHP includes
├── parts/                 # Template parts
├── patterns/              # Block patterns
├── templates/             # Block templates
├── styles/                # Style variations
├── src/                   # Source files (JS, CSS)
├── tests/                 # Test files
├── guidelines/            # Coding and contribution guidelines
├── docs/                  # Documentation
├── .github/               # GitHub workflows and templates
├── DEVELOPMENT.md         # Development setup guide
├── AGENTS.md              # Agent instructions
├── CONTRIBUTING.md        # This file
└── CHANGELOG.md           # Version history
```

---

## Standards and Guidelines

**Key Resources:**
- **Block Theme Development:** See [AGENTS.md](./AGENTS.md) — prefer `theme.json` and block components
- **WordPress Skills:** See `.claude/skills/` for WordPress-specific agent skills and documentation
- **Guidelines:** See `guidelines/` for accessibility, CSS, testing, and more
- **LightSpeed Standards:** See [organisation repository](https://github.com/lightspeedwp/.github/tree/develop/instructions)

**When to Update Documentation:**
- Any user-facing change should update relevant docs
- Breaking changes must be documented
- New features should include examples

---

## Questions or Issues?

- **GitHub Issues:** Use the [issue templates](https://github.com/lightspeedwp/.github/issues/new/choose) from lightspeedwp/.github
- **Documentation:** See `guidelines/`, `docs/`, and [DEVELOPMENT.md](./DEVELOPMENT.md)
- **Agent instructions:** See [AGENTS.md](./AGENTS.md) and [.claude/README.md](./.claude/README.md)
- **LightSpeed Org:** See [lightspeedwp/.github](https://github.com/lightspeedwp/.github)

---

## See Also

- [DEVELOPMENT.md](./DEVELOPMENT.md) — Local development setup
- [AGENTS.md](./AGENTS.md) — Agent instructions and coding rules
- [.claude/README.md](./.claude/README.md) — Claude Code configuration
- [LightSpeed Contributing Guide](https://github.com/lightspeedwp/.github/blob/develop/CONTRIBUTING.md) — Organisation guidelines
- [Block Theme Scaffold](https://github.com/lightspeedwp/block-theme-scaffold) — Generator and tooling

---

**Thank you for contributing to {{theme_name}}! 🎉**
