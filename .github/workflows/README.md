---
title: Workflows Directory
description: CI/CD workflow automation and configuration
category: Project
type: Index
audience: Developers
date: 2025-12-01
---

# GitHub Actions Workflows

This directory contains GitHub Actions workflow definitions for the scaffold
repository. Generated themes carry their own workflows from
[`theme-template/.github/workflows/`](../../theme-template/.github/workflows/).

## Workflows

| Workflow | Description |
|----------|-------------|
| **block-theme-build-and-e2e.yml** | Runs the scaffold tooling's lint and unit tests on push/PR |
| **code-quality.yml** | JS test coverage (Codecov) and ESLint reports on push/PR |
| **theme-generation.yml** | Generates themes from fixture configs and runs the generated theme's lint, tests, build, PHP checks and E2E |
| **theme-json-validate.yml** | Validates `theme-template/theme.json` against the local schema |
| **release-scaffold.yml** | Validates a scaffold release on `v*.*.*` tags |

## Configuration

Required repository secrets:

- `CODECOV_TOKEN` - Codecov upload token (optional; the upload does not fail the build)

## Usage

GitHub Actions automatically executes these workflows based on configured triggers. Check individual workflow files for specific configuration details.
