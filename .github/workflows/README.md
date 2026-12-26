# GitHub Workflows

This folder contains GitHub Actions workflows that enforce code quality, run tests, and automate releases for the block-theme-scaffold and generated themes.

## Workflow Directory

Each workflow handles a specific phase of the development lifecycle:

| Workflow | Trigger | Purpose | Status badge |
| --- | --- | --- | --- |
| **block-theme-build-and-e2e.yml** | Push to `develop`; PR open/update | Runs linters, builds theme, runs end-to-end tests; gates PR merges | Required ✅ |
| **release.yml** | Tag creation `v*` | Builds releases, creates GitHub Releases, publishes to WordPress.org | Conditional 🏷️ |

Legend:
- **Required ✅** — Must pass before merging PRs to `develop`
- **Conditional 🏷️** — Runs only on release tags

## CI/CD Gates (Required Workflows)

Before merging a pull request to `develop`, these workflows must pass:

### block-theme-build-and-e2e.yml
- **JavaScript linting** — ESLint checks formatting and code quality
- **CSS linting** — Stylelint ensures BEM naming and consistency
- **Build verification** — Theme builds successfully
- **End-to-end tests** — Playwright tests run against wp-env with the theme activated
- **JSON validation** — Validates `theme.json` and `package.json`
- **Markdown linting** — Markdownlint for documentation

**If the gate fails**: The PR is marked as requiring updates. Code changes must fix the failures; they cannot be ignored or overridden.

## Conditional Workflows (Release Only)

These workflows trigger on semantic version tags (`v1.0.0`, `v1.0.1`, etc.):

### release.yml
Automated release pipeline:
1. Validates the commit on the tag
2. Runs full test suite (must pass)
3. Generates changelog from commits since last release
4. Creates a GitHub Release with the changelog
5. Publishes to WordPress.org (if configured)

**Prerequisites**: Tag must be on `main` and follow semantic versioning.

## Status Badges

Generated themes can include CI/CD status badges in their README:

```markdown
[![Build](https://github.com/owner/theme/actions/workflows/block-theme-build-and-e2e.yml/badge.svg)](https://github.com/owner/theme/actions/workflows/block-theme-build-and-e2e.yml)
```

Replace `owner` and `theme` with your repository values. Badges link to workflow runs so contributors can see what's being checked.

## Running Workflows Locally

To test a workflow locally before pushing:

```bash
# Install act (GitHub Actions runner)
brew install act

# Run a specific workflow
act -j lint

# Run the full CI pipeline
act pull_request
```

See [act documentation](https://nektosact.com/) for more options.

## Troubleshooting Workflow Failures

### block-theme-build-and-e2e.yml fails

1. **Fix linting errors**:
   ```bash
   npm run format        # Auto-fix JavaScript/CSS/JSON
   npm run lint:fix      # Auto-fix ESLint
   ```

2. **Fix tests**:
   ```bash
   npm run test:e2e      # Playwright tests (requires wp-env)
   ```

3. **Validate build**:
   ```bash
   npm run build
   npm run lint:json     # Validate theme.json
   ```

Then push the fixes. The workflow will re-run automatically on push.

### release.yml fails to publish

Check:
1. **Tag format**: Must be `v1.0.0` (semantic version)
2. **Tag location**: Must be on `main` branch
3. **Test suite**: Must pass on the tagged commit
4. **WordPress.org setup**: Check organisation secrets if deploy step fails

## Workflow Configuration Files

| File | Purpose |
| --- | --- |
| `.github/workflows/*.yml` | Workflow definitions |
| `package.json` | Defines scripts that workflows run |
| `.eslintrc.json` / `.stylelintrc.json` | Linting rules |
| `.wp-env.json` | WordPress environment for e2e tests |
| `theme.json` | Block theme configuration |

## Generated Themes

When a theme is generated from this scaffold:

1. All workflows are copied to `theme-template/.github/workflows/`
2. Workflow names and references are templated with theme-specific variables
3. Generated themes inherit the same CI/CD gates and release automation
4. Customisations to workflows should happen in the generated theme, not the scaffold

## Pull Request Templates

This repository inherits **pull request and issue templates from the LightSpeed organisation:**

- **PR Templates:** https://github.com/lightspeedwp/.github/tree/develop/.github/PULL_REQUEST_TEMPLATE
- **Issue Templates:** https://github.com/lightspeedwp/.github/tree/develop/.github/ISSUE_TEMPLATE

Do not add duplicate templates to this repository. All projects in the organisation use the shared templates from `lightspeedwp/.github`.

## Related Documentation

- [.github/agents/block-theme-build.agent.md](../agents/block-theme-build.agent.md) — Block Theme Build Agent specification
- [AGENTS.md](../AGENTS.md) — LightSpeed organisation rules and agent directory
- [CONTRIBUTING.md](../CONTRIBUTING.md) — Contributor guidelines
- [../block-plugin-scaffold/.github/workflows/README.md](../../block-plugin-scaffold/.github/workflows/README.md) — Plugin scaffold workflows (reference)

## See Also

- **Status badges** — Copy-paste badges into generated theme READMEs
- **Release automation** — Tag-driven publishing to WordPress.org
- **Local testing** — Use `act` to test workflows before pushing
- **Build agent** — See [block-theme-build.agent.md](../agents/block-theme-build.agent.md) for the AI agent that powers build/test automation
