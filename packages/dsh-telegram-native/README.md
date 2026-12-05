# Native Telegram transport for DSH

**This package connects the existing Telegram/tmux hub to exact ordinary DSH sessions.** The hub owns chat bindings; DSH owns conversation history. The package keeps its existing `@homelab/dsh-telegram-native` identity for installation compatibility.

An administrator uses `/bind dsh <project>` in Telegram and selects an existing session or explicitly creates a new one. Runtime, profile, session ID and per-binding capability identify the target. Project paths and display names are not session identities. Unbinding preserves the DSH conversation.

The bridge uses the private hub Unix socket under the existing Telegram state directory. Normal text uses steer; queued text uses queue. A positive admission receipt is not a completed task. Disconnects do not authorize an automatic resend.

## Team reply subscription

A separate read-only subscription routes replies to supporter messages into an exact DSH session. Configure `~/.config/dsh-telegram/thread-subscription.json`, or the existing `DSH_TELEGRAM_THREAD_SUBSCRIPTION` variable. The JSON contains `url`, `key`, `sessionId`, `afterMessageId`, `cursorPath`, and either `credentialFile` or `credential`. Only HTTPS or loopback HTTP endpoints are accepted. Credential files contain the full Bearer authorization header and must be private.

`replyBinding` contains `sessionId`, `chatId`, `supporterId`, `allowedSenderIds`, `afterMessageId`, and optionally `threadId`. Session ID and message boundary must agree with the outer subscription. Optional `display` labels are presentation only. The reader is the existing telegram-mcp process; this package never starts another Telegram account client.

Each accepted event carries the original message, reply, sender and links. Source identities must be verified by the authenticated reader. Only configured senders replying to the configured supporter in the same chat qualify. Historical events below the boundary are skipped. The saved cursor advances after DSH admission; stable request IDs deduplicate a crash between admission and cursor persistence.

The companion terminal panel can display the binding and cursor without exposing credentials. Installation-specific chat IDs, accounts and session mappings belong to host configuration, not this source package.

## Validation

From the Cyrus root:

```sh
node --test packages/dsh-telegram-native/*.test.mjs
```

Fixture tests cover exact-session routing, capability revocation, reconnection, queue admission, reply filters and cursor recovery. Live acceptance must also verify the receiving DSH journal and a real reply. Media, TUI control and archive/history operations are outside the native DSH text transport.

`IMPORT.json` records the source snapshot and imported hashes. Local changes after import belong to Cyrus.
