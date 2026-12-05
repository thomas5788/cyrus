# Sites and application catalog for DSH

**This DSH bundle reads the existing hub's shared resource catalog and exposes guarded Console stand controls.** It retains the `@homelab/dsh-resources` installation identity. Source configuration stays in `~/.config/agent-workspace/resources.json`.

The `console-wt` adapter reads the existing Console registry. The `sites` adapter exposes configured sites. Availability checks combine directory presence, current Docker metadata and a bounded request to the configured local application endpoint. A successful response proves homepage reachability, not authentication or a complete user scenario.

The sidebar shows external URLs and per-stand status. A session tab can open the URL in the installed DSH Browser; the global panel opens a normal browser tab. Loopback addresses remain internal and are not offered as external URLs.

Stand actions revalidate the exact registered target. Sleep calls the existing `wt stand sleep` and preserves the worktree and database. Delete requires the exact stand name and calls `wt rm` without force. Dirty/untracked files and unpushed commits block deletion. An uncertain error requires a state refresh before another request. Shared stacks and configured sites do not receive destructive controls.

UI actions and the agent tool use the same Host handler. This imported handler still delegates to the existing Console CLI. Source consolidation does not assert that the separate lifecycle API has taken ownership of live stand operations.

Build the socket client from the sibling hub package and compile the browser UI:

```sh
bun run build
bun run test
```

Tests exercise a real Unix socket and shared hub dispatcher, malformed/closed responses, status classification and exact guarded-action targets. `IMPORT.json` records the source snapshot; subsequent package-local edits belong to Cyrus.
