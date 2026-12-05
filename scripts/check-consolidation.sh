#!/usr/bin/env bash
set -euo pipefail

CYRUS_ROOT=$(realpath "$(dirname "${BASH_SOURCE[0]}")/..")
cd "$CYRUS_ROOT"

node --test packages/dsh-telegram-native/*.test.mjs packages/dsh-telegram-live/*.test.js
bun test packages/dsh-telegram-native/wire.test.ts
pnpm --filter cyrus-edge-worker exec vitest run src/lifecycle
pnpm --filter cyrus-edge-worker run typecheck
(
  cd packages/telegram-tmux-channels
  bun run typecheck
  bun test tests/native-dsh.test.ts tests/dsh-binding-flow.test.ts tests/terminal-control.test.ts tests/state-repo.test.ts tests/shepherd-protocol-store.test.ts
)
(
  cd packages/dsh-resources
  bun run build
  bun run test
)
PYTHONPATH="$CYRUS_ROOT/vendor/github-to-sqlite${PYTHONPATH:+:$PYTHONPATH}" \
  "${MIRROR_PYTHON:-python3}" -m pytest \
  vendor/github-to-sqlite/tests/test_query_api.py vendor/github-to-sqlite/tests/test_sync_receipts.py -q
docker compose --env-file compose.env.example --profile test-tmux config --quiet
git diff --check
