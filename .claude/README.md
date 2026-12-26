# Claude Code Configuration

This folder contains Claude Code settings and extensions for the block-theme-scaffold.

## Files

- **settings.json** — Claude Code settings that apply to everyone working on this scaffold
- **settings.local.json** — Machine-specific overrides (Git-ignored; create from `settings.local.json.example`)
- **skills/** — Symlinks to shared agent skills

## Settings

### Enabled Plugins

This scaffold enables the `ls-claude-agents-router` plugin from the LightSpeed marketplace, which loads organisation agents from `lightspeedwp/.github` into Claude Code.

To use this plugin:
1. Clone `~/.github` from `lightspeedwp/.github` on the `develop` branch
2. Run `gh auth login` to authenticate with GitHub
3. Run `gh auth setup-git` to set up Git access
4. Claude Code will offer to install the plugin when you open this folder

## Skills

Skills in `skills/` are symlinks to `../.agents/skills/`. The WordPress skills are vendored from WordPress/agent-skills.

To refresh vendor skills, run:
```bash
npm run sync:agent-skills
```

## Block Theme Development

Prefer `theme.json` settings and styles, block markup, patterns and template parts over custom CSS and PHP:

- Use `wp-block-themes` skill for `theme.json`, templates, parts and style variations
- Use `wp-patterns` skill for block patterns
- Use `wp-block-development` skill for custom blocks

All theme files live in `theme-template/`. The generator copies only that folder; the repository root holds tooling (`scripts/`, `.github/`, `docs/`).

## Linting and Testing

Before handing work over, run:
```bash
npm run lint
npm test
```

## Local Overrides

Create `.claude/settings.local.json` from the `.example` file to override settings for this machine only:

```bash
cp .claude/settings.local.json.example .claude/settings.local.json
```

This file is Git-ignored and will not be committed.

## See Also

- [CLAUDE.md](../CLAUDE.md) — Project-specific agent instructions
- [AGENTS.md](../AGENTS.md) — Block theme automation guidelines and coding standards
- `.agents/skills/` — Shared agent skills and WordPress capabilities
