# Source provenance

This directory is ordinary Cyrus source, imported from `telegram-tmux-channels` in https://github.com/troman29/claude-plugins at commit `74b99523eeafa26ba68f57507fbdbf8237895ff5`. The project is a fork of Anthropic's official `telegram@claude-plugins-official`. Preserve the included Apache-2.0 LICENSE and original attribution when redistributing.

`IMPORT.json` records each original imported path and SHA-256. `TERMINAL-CONTROL-IMPORT.json` records the separately migrated working-tree patch: terminal-control protocol, handlers, stop guards, tests and plugin metadata. Both original bytes and patch provenance remain auditable; the old checkout was not modified or reset.

The imported Dockerfile and nested docker-compose.yml are upstream integration-test fixtures. Root Compose owns this repository's deployment. `Dockerfile.cyrus-test` builds an isolated image with its own locked Bun dependencies and tests; no host sessions, credentials or external source checkout are needed. The hub remains an optional host execution adapter where its tmux sessions live.

The Bun package is excluded from the pnpm workspace and keeps `bun.lock`. Install independently with `bun install --frozen-lockfile`. The DSH bundles are adjacent independent packages with their own runtime boundaries; the existing pnpm core lockfile is unchanged. Existing state paths and session history remain installation data.
