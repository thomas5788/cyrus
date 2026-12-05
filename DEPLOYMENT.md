# Deployment

**The root Compose manifest is the common service deployment.** Telegram/tmux is an optional execution adapter and runs on the machine that owns its sessions. Existing host tmux sessions do not become container sessions when the common service moves to Compose.

## Repository contents

```text
Cyrus root
├── apps/* and packages/*         existing Cyrus CLI, workers, runners and transports
├── packages/telegram-tmux-channels   hub, Shepherd delivery, stubs, hooks and tests
├── packages/dsh-telegram-native      exact-session DSH transport and team replies
├── packages/dsh-telegram-live        DSH terminal panel and binding projection
├── packages/dsh-resources            DSH resource catalog and guarded stand UI
└── vendor/github-to-sqlite           pinned Python submodule: importer, API, sync and enrichment
```

The Telegram source is ordinary code, with its Apache-2.0 license and import manifests. The DSH bundles retain their existing package names for installation compatibility. Host configuration, credentials, bot state, session journals, existing SQLite databases and project-specific Console teardown stay outside this source repository.

## Dependencies and checks

Initialize the Python submodule before building. The pnpm workspace contains the existing Cyrus packages. Bun and DSH bundles keep their independent lockfiles and package lifecycles; the root workspace excludes them deliberately.

```sh
git submodule update --init vendor/github-to-sqlite
pnpm install --frozen-lockfile
(cd packages/telegram-tmux-channels && bun install --frozen-lockfile)
(cd packages/dsh-telegram-live && npm ci --ignore-scripts)
python3 -m pip install -e ./vendor/github-to-sqlite pytest
pnpm test:consolidation
```

The Python project declares its dev dependency group separately. Use an existing Python environment containing pytest and the importer, or install the project and pytest into an installation-owned virtual environment. `MIRROR_PYTHON` selects that interpreter for the root checks; it is not a source dependency on another checkout. DSH fixture checks require the installed Linux DSH runtime at `~/.local/share/dsh`; they are integration checks for an existing DSH installation. The isolated hub image does not require that runtime.

## Compose

Copy `compose.env.example` into a private installation configuration and set real absolute paths. Bind sources must exist. Keep the same host project paths inside the container.

```sh
docker compose --env-file compose.env.example config --quiet
docker compose --env-file compose.env.example build cyrus github-mirror
```

`cyrus` runs non-root with an explicit Cyrus home and project mount. It contains Node, Python and Git; authenticated Claude/Codex executors and Docker administration are installation concerns. Do not mount the entire home or enable privileged mode to bypass a missing adapter boundary.

`github-mirror` serves the existing database and sync receipt through the importer-owned read-only API. Database/state mounts are read-only and its API token is a Compose secret. No host port is published.

The optional `sync` profile runs one configured Python writer pass and exits. Set `MIRROR_SYNC_CONFIG_FILE` to reviewed coverage and provide `GITHUB_TOKEN` through the private process environment. The example uses placeholder repositories and does not discover or change installation coverage. No scheduler is installed by Compose.

```sh
docker compose --profile sync run --rm github-sync
```

Before enabling this writer, stop or reconcile existing sync/webhook writers. The Python `sync` file lock serializes other `sync` commands; a legacy writer that ignores that lock remains an independent authority.

The optional `test-tmux` profile builds an isolated test adapter with image-local source/dependencies and a separate home volume. It has no production secrets, host session mount or automatic Telegram poller. The minimal fixture includes tmux, not authenticated Claude/Codex CLIs.

## Host adapters

Install the three DSH bundles from `packages/dsh-telegram-native`, `packages/dsh-telegram-live` and `packages/dsh-resources` through the existing DSH Plugin Manager. Keep existing private subscription files and hub state. Run the hub from `packages/telegram-tmux-channels/src/hub.ts` after dependency installation and receiving-side acceptance. Update installed hooks, MCP launchers and statusline paths together when moving a host to this source.

The repository also exposes the channel plugin as the `cyrus-integrations` marketplace:

```sh
claude plugin marketplace add /path/to/cyrus
claude plugin install telegram-tmux-channels@cyrus-integrations
```

Existing running agents keep their loaded plugin code until their normal next launch; do not terminate conversations merely to replace that code.

The lifecycle API is part of the existing edge worker and remains disabled without explicit configuration. Merely installing Compose does not transfer ownership from Console, DSH or Telegram. Unknown operations require reconciliation; never clear a lock merely because a request timed out. Stopping a turn, stopping a process, unbinding, archiving a conversation and deleting a worktree remain separate actions.

## Operational boundary

The repository consolidation packages and checks the source. It does not claim that existing installations have completed their lifecycle, webhook or executor migration. Live cutover requires reviewed credentials and mounts, one-poller/one-writer checks, a rollback release, and verification on the receiving side. Existing runtime state and legacy checkouts are preserved for that handover.
