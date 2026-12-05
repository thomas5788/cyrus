# Stand lifecycle integration

This module is an unactivated migration slice in the existing edge worker, not a separate service. It calls Console's `scripts/wt.py guarded-action` for explicit stop/delete requests. The Console adapter is still under review. Do not enable mutation against live stands until that review and fixture validation are complete.

The module registers routes only when `lifecycle.json` exists under the configured Cyrus home. No such configuration is created by this change. Configuration contains `consoleRoot`, `registryPath` and `tokenFile`, all absolute paths. The credential file must contain at least 32 bytes after trimming. Deployment owns credentials and filesystem permissions.

Authenticated endpoints under `/api/lifecycle`:

- `GET /stands`: read-only registry/Docker inventory, slot and path conflicts, missing workspace paths and containers without a registered nonzero Console slot. Registry or Docker failures return 503, not an empty inventory.
- `POST /operations`: `operationId` (UUID), `action` (`stop` or `delete`), `slug`, `revision` (SHA-256), and `confirm` (exact slug).
- `GET /operations/:operationId`: read the recorded operation.

The same operation ID and payload return the existing operation without executing again. A different payload conflicts. The journal records `dispatching` before invoking Console, then `completed` after a successful exit. Errors, timeouts, or recovered in-flight operations are `unknown`. Unknown operations block further mutations of that stand. They require reconciliation, which this slice does not yet implement. The API's confirmation field binds intent to a target; it does not attest a human click.

The append-only journal is synchronized before dispatch. Corrupt, truncated or conflicting operation histories fail closed. A failed append blocks every new mutation until journal recovery, including operations for other stands. The transport client never automatically retries POST; after an uncertain response it reads the same operation ID. A persistent exclusive writer lock prevents a second process from opening the lifecycle journal. Clean server shutdown removes the lock; a crash leaves it in place. Recovery is intentionally manual pending a verified reconciliation implementation. Never remove that lock merely because a request timed out.

This slice does not transfer ownership from existing Telegram, DSH, or Console callers. It does not yet implement DSH cleanup notifications, client switching, archive/history operations, orphan repair, or durable per-stage Console recovery. Enabling it alone would leave parallel lifecycle authorities and is therefore not a completed migration.

Tests use real temporary journals, HTTP routing, and fixture Python subprocesses. They verify operation delivery semantics, not the safety of the real Console teardown. No live stand actions are needed to run them.
