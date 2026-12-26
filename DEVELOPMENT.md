---
title: Block Theme Scaffold Development
description: Setup and contribution guide for the block theme generator scaffold
type: Guide
last_updated: 2026-12-26
---

# Block Theme Scaffold Development

This is a **generator scaffold**, not a WordPress repository. It provides tooling to create block theme templates.

## Prerequisites

- [Node.js](https://nodejs.org/) 26.13.0 or later (see `.nvmrc`)
- [npm](https://www.npmjs.com/) 10 or later

## Installation & Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

   > **Note on scripts:** npm 11+ only runs install scripts with `allowScripts` approval. This scaffold's dependencies use prebuilt binaries, so no approval needed.

2. **Verify the setup:**

   ```bash
   npm run lint
   npm run test:agent-skills
   ```

## Development Scripts

**Agent Tooling** (TypeScript scripts in `scripts/`):

- `npm run sync:agent-skills` - Sync WordPress agent skills from the vendored source
- `npm run test:agent-skills` - Run Jest tests for agent tooling (80% coverage enforced)

**Theme Template** (the actual generated theme template in `theme-template/`):

- See `theme-template/DEVELOPMENT.md` for theme template development

**Validation:**

- `npm run lint` - Lint all source files and configuration
- `npm run format:check` - Check code formatting

## Project Structure

| Path | Purpose |
| --- | --- |
| `theme-template/` | The source for generated block themes (see `theme-template/DEVELOPMENT.md`) |
| `scripts/` | TypeScript tooling (agent skills sync, generators, etc.) |
| `.agents/skills/` | Symlinks to shared agent skills from `.agents/` |
| `.github/agents/` | Scaffolds's own agents and workflows |
| `docs/` | Scaffold documentation |

## Git Hooks

`npm install` sets up a pre-commit hook with [Lefthook](https://lefthook.dev/). The hook:

1. Checks branch naming: `{type}/{scope}-{title}` (e.g., `feat/sync-skills`)
2. Requires `CHANGELOG.md` entries for code changes
3. Runs linters on staged files
4. Validates agent tooling tests

Skip a check with `LEFTHOOK_EXCLUDE=check1,check2 git commit`, or all with `--no-verify`.

## Testing Agent Skills

The agent tooling is tested with Jest. Before submitting changes:

```bash
npm run test:agent-skills
```

Coverage is enforced at 80%. Check coverage with:

```bash
npm run test:agent-skills -- --coverage
```

## Generating a Theme from This Scaffold

The `theme-template/` folder is the source for generated themes. To create a new theme:

1. See `theme-template/DEVELOPMENT.md` for the template's own development guide
2. Use your generation tooling to copy `theme-template/` and substitute mustache variables

## Documentation

- **Theme Template:** [theme-template/DEVELOPMENT.md](theme-template/DEVELOPMENT.md)
- **Agent Skills:** `.agents/skills/VENDORED.md` (what's included and from where)
- **Coding Standards:** `.github/instructions/coding-standards.instructions.md`

---

**Block Theme Scaffold** | [GPL-2.0-or-later](https://www.gnu.org/licenses/gpl-2.0.html)
