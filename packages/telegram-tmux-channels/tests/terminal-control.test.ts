import { expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const hubPath = join(import.meta.dir, '../src/hub.ts')
const key = '-100/42'
const sessionId = '93d64c47-1d75-4a27-8279-164ffc533361'
const tmuxFixture = `#!/bin/sh
case "$1" in
  capture-pane) /usr/bin/cat "$TERMINAL_SCREEN" ;;
  display-message) printf 'claude\\n' ;;
  send-keys)
    printf '%s\\n' "$*" >> "$TERMINAL_KEYS"
    case "$*" in *C-c) kill "$(/usr/bin/cat "$TERMINAL_PROCESS")";; esac ;;
  *) exit 3 ;;
esac
`

for (const [scenario, screen, requiresConfirmation] of [
  ['idle', '❯ ', false],
  ['busy', '✻ Thinking… (12s)\n❯ ', true],
] as const) {
  test(`terminal sleep preserves the binding and history (${scenario})`, async () => {
    const root = mkdtempSync(join(tmpdir(), 'terminal-control-'))
    try {
      const paths = prepareFixture(root, screen)
      const child = Bun.spawn([process.execPath, '-e', fixtureRun(paths, requiresConfirmation)], {
        env: { ...process.env, HOME: root, TELEGRAM_STATE_DIR: root, TELEGRAM_BOT_TOKEN: '123:TEST', TELEGRAM_MUX: 'tmux',
          TELEGRAM_DEBUG_LOG: '0', TERMINAL_SCREEN: paths.screen, TERMINAL_KEYS: paths.keys, TERMINAL_PROCESS: paths.pid,
          PATH: `${paths.bin}:${process.env.PATH}` },
        stdout: 'ignore', stderr: 'pipe', signal: AbortSignal.timeout(6000),
      })
      const [exitCode, stderr] = await Promise.all([child.exited, new Response(child.stderr).text()])
      expect(exitCode, stderr).toBe(0)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
}

function prepareFixture(root: string, screen: string) {
  const paths = { bin: join(root, 'bin'), cwd: join(root, 'project'), bindings: join(root, 'bindings.json'),
    screen: join(root, 'screen'), keys: join(root, 'keys'), pid: join(root, 'pid'), transcript: '' }
  const transcriptDir = join(root, '.claude', 'projects', paths.cwd.replace(/[^A-Za-z0-9]/g, '-'))
  paths.transcript = join(transcriptDir, `${sessionId}.jsonl`)
  for (const directory of [paths.bin, paths.cwd, transcriptDir]) {
    mkdirSync(directory, { recursive: true })
  }
  writeFileSync(paths.bindings, JSON.stringify({ [key]: { dir: paths.cwd, tmux: 'terminal-test', sessionId } }))
  writeFileSync(paths.screen, screen)
  writeFileSync(paths.transcript, '{}\n')
  writeFileSync(join(paths.bin, 'tmux'), tmuxFixture, { mode: 0o700 })
  return paths
}

function fixtureRun(paths: ReturnType<typeof prepareFixture>, requiresConfirmation: boolean) {
  return `
    import assert from 'node:assert/strict';
    import { readFileSync, writeFileSync, existsSync } from 'node:fs';
    const { handleStubMessage } = await import(${JSON.stringify(hubPath)});
    const paths = ${JSON.stringify(paths)};
    const selection = { key: ${JSON.stringify(key)}, sessionId: ${JSON.stringify(sessionId)}, cwd: paths.cwd };
    const terminal = Bun.spawn(['/usr/bin/sleep', '10'], { stdout: 'ignore', stderr: 'ignore' });
    try {
      writeFileSync(paths.pid, String(terminal.pid));
      const stub = { write() {} };
      await handleStubMessage(stub, { op:'subscribe', session:{ agent:'claude', pane:'%1', pid:terminal.pid, cwd:paths.cwd, bindingKeys:[selection.key] } });
      async function request(action, overrides = {}) {
        let reply;
        await handleStubMessage({ write: frame => { reply = JSON.parse(frame); } }, { op:'terminal-control', id:1, ...selection, action, ...overrides });
        assert.equal(reply?.ok, true);
        return JSON.parse(reply.result);
      }
      assert.equal((await request('sleep', { sessionId:'another-session' })).outcome, 'changed');
      assert.equal((await request('sleep', { cwd:paths.cwd + '-other' })).outcome, 'changed');
      const originalScreen = readFileSync(paths.screen, 'utf8');
      writeFileSync(paths.screen, '❯ Unsent draft');
      assert.equal((await request('model')).outcome, 'busy');
      assert.equal((await request('sleep')).outcome, 'busy');
      writeFileSync(paths.screen, originalScreen);
      assert.equal((await request('inspect')).details.canStop, true);
      assert.equal(existsSync(paths.keys), false);
      const initial = await request('sleep');
      ${requiresConfirmation ? `
        assert.equal(initial.outcome, 'confirm');
        assert.equal(existsSync(paths.keys), false);
        assert.equal((await request('sleep', { confirm:'forged' })).outcome, 'changed');
        assert.equal(existsSync(paths.keys), false);
        assert.equal((await request('sleep', { confirm:initial.confirm })).outcome, 'stopped');
      ` : `assert.equal(initial.outcome, 'stopped');`}
      assert.equal(readFileSync(paths.transcript, 'utf8'), '{}\\n');
      const saved = JSON.parse(readFileSync(paths.bindings, 'utf8'))[selection.key];
      assert.deepEqual([saved.sessionId, saved.dir, saved.closed], [selection.sessionId, paths.cwd, true]);
    } finally {
      terminal.kill();
      await terminal.exited;
    }
    process.exit(0);
  `
}
