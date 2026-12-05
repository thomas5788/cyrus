# Terminal sessions in DSH

**The existing DSH terminal panel lists hub-owned Claude Code and Codex sessions.** It also displays configured Telegram-to-DSH team-reply subscriptions. Package identity remains `@homelab/dsh-telegram-live` for installation compatibility.

Sessions are grouped by their main project, including linked and nested Git worktrees. Search matches project, session and working folder. Sleeping conversations remain visible while their working folder exists. Native DSH conversations are not presented as tmux terminals.

Wake resumes the exact saved conversation through the hub. Sleep stops its terminal process while preserving the conversation and folder. Busy sessions require confirmation. Interrupt sends Escape without stopping the process. Restart, pinning, model selection, compaction and queue controls depend on current hub capabilities and exact session ownership. Unknown or stale targets fail rather than starting a replacement conversation.

The panel uses React slots and the installed DSH theme tokens. Host routes use DSH authentication. The binding view exposes routing, display labels and a cursor; matching configuration is not proof of a healthy active transport. Secrets and reader endpoint credentials are never included in the projection.

Install the independently locked UI dependency in this directory:

```sh
npm ci --ignore-scripts
```

Run checks from the Cyrus root:

```sh
node --test packages/dsh-telegram-live/*.test.js
```

The imported terminal-control protocol requires hub 2.24.0. Terminal input requires tmux; the selected hub multiplexer still owns process lifecycle. Unbinding, creating conversations and deleting worktrees remain separate operations.

`IMPORT.json` records the source snapshot and imported hashes. Local changes after import belong to Cyrus.
