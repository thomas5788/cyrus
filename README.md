# Ricochet

**Ricochet routes work between GitHub, chat and agent sessions: a request reaches the session that owns it, and the result goes back where the request came from.** It joins an issue-driven agent engine, a Telegram/tmux session hub, DSH adapters and a local GitHub mirror in one repository.

```mermaid
flowchart LR
    GitHub["GitHub<br/>issues · PRs · CI · reviews"] <--> Engine
    Trackers["Linear · Slack · GitLab · Plane · Zulip"] <--> Engine
    Telegram["Telegram topics and DMs"] <--> Hub
    Engine["Cyrus engine<br/>webhooks · routing · worktrees · runners"] -- "PR events" --> Hub
    Hub["Session hub<br/>bindings · queue · delivery"] <--> Sessions["Agent sessions<br/>Claude Code · Codex · DSH via tmux or native transport"]
    Engine <--> Runners["Runner sessions<br/>Claude · Codex · Cursor · Gemini · OpenCode"]
    GitHub --> Mirror["GitHub mirror<br/>sync → SQLite → read API"]
```

## Components

| Path | Role |
|---|---|
| `apps/cli`, `packages/*` (`cyrus-*`) | **Cyrus engine.** Receives tracker and GitHub webhooks, selects a repository, creates a worktree, runs an agent CLI and posts activity back. |
| `packages/telegram-tmux-channels` | **Session hub.** One Telegram poller binds topics and DMs to Claude Code, Codex or DSH sessions, delivers messages and controls tmux. Also ships as the `telegram-tmux-channels` plugin. |
| `packages/dsh-telegram-native`, `packages/dsh-telegram-live`, `packages/dsh-resources` | **DSH adapters.** Exact-session transport, the terminal sessions panel and the sites and stands catalog. |
| `vendor/github-to-sqlite` | **GitHub mirror** (submodule). Imports GitHub data into SQLite, runs configured sync and serves a read-only query API. |

## How requests travel

**Into a session.** Tracker and GitHub webhooks enter the Cyrus engine, which starts or continues a runner session in the issue's worktree. Telegram messages enter the hub, which delivers them to the bound session; `/queue` holds a message until the current turn ends. PR events — CI results, reviews, comments, merges — enter the engine, which normalizes them and sends them to every hub; the hub that owns the PR's session delivers the event between turns.

**Back out.** Runner sessions post activity and replies to the tracker or PR they came from. Hub sessions answer through the `reply` tool into the same Telegram topic. The mirror never routes messages: it gives sessions and services fresh read-only context.

## Current boundaries

PR event handling is split: the engine filters and fans out events (`packages/edge-worker/src/shepherd`), while the hub owns PR-to-session ownership, durable inbox and delivery (`packages/telegram-tmux-channels/src/shepherd`). Its settings still use the `SHEPHERD_*` names described in [PR events](docs/PR_SHEPHERD.md). While it is enabled, the engine does not start its own GitHub sessions.

The engine's internal message bus defines the shared message shape but does not yet drive sessions, and its session registry lives in memory. The core service runs on the host; the root Compose deployment is built and tested but not cut over. See [Deployment](DEPLOYMENT.md) for package boundaries, lockfiles, Compose profiles and the operational cutover rules.

## Getting started

```sh
git submodule update --init vendor/github-to-sqlite
pnpm install --frozen-lockfile
pnpm build
pnpm test:consolidation
```

Engine setup — GitHub App, Linear, Slack and runners — follows the engine guides in [`docs/`](docs/), starting with [Self-hosting](docs/SELF_HOSTING.md) and the [configuration reference](docs/CONFIG_FILE.md). Hub setup and commands live in the [hub README](packages/telegram-tmux-channels/README.md).

## Upstream

The Cyrus engine comes from [ceedaragents/cyrus](https://github.com/ceedaragents/cyrus). Its packages keep their `cyrus-*` names, CLI and `~/.cyrus` home, so upstream changes merge without renames. The session hub comes from `telegram-tmux-channels`, imported as ordinary source with its provenance manifests.

## License

Apache 2.0 — see [LICENSE](LICENSE).
