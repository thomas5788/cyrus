# Packages

**Each package owns one boundary of Ricochet.** The `cyrus-*` packages form the engine's pnpm workspace and keep their upstream names; the hub and DSH adapters keep their own toolchains and lockfiles.

## Engine core

| Package | Role |
|---|---|
| `core` (`cyrus-core`) | Shared types, config schemas, session model and persistence, internal message bus types. |
| `edge-worker` (`cyrus-edge-worker`) | Webhook handling, repository routing, worktrees, prompt assembly, PR event fan-out (`src/shepherd`) and the lifecycle API (`src/lifecycle`). |
| `config-updater` (`cyrus-config-updater`) | Applies configuration updates pushed by the hosted Cyrus service. |
| `cloudflare-tunnel-client` | Exposes a local engine to the hosted service through a Cloudflare tunnel. |
| `mcp-tools` (`cyrus-mcp-tools`) | Runner-neutral MCP tool servers available to sessions. |

## Event transports

`github-event-transport`, `gitlab-event-transport`, `linear-event-transport`, `slack-event-transport`, `plane-event-transport` and `zulip-event-transport` receive and verify webhooks from their platform and hand events to the edge worker. The GitHub transport also mints GitHub App installation tokens.

## Runners

`claude-runner`, `codex-runner`, `cursor-runner`, `gemini-runner` and `opencode-runner` wrap one agent CLI each and map its stream into shared runner messages. `simple-agent-runner` answers enumerated questions such as classification.

## Session hub and adapters

| Package | Role |
|---|---|
| `telegram-tmux-channels` | Telegram poller, topic bindings, tmux control, PR event delivery to owning sessions, Claude Code and Codex plugin. Bun. |
| `dsh-telegram-native` | Exact-session Telegram transport and team reply subscription for DSH. |
| `dsh-telegram-live` | DSH terminal sessions panel. |
| `dsh-resources` | DSH sites and stands catalog with guarded stand actions. |

The GitHub mirror lives outside `packages/`, as the `vendor/github-to-sqlite` submodule.
