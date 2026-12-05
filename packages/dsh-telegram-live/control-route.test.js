import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import test from 'node:test'

const execute = promisify(execFile)
const pluginUrl = new URL('./index.js', import.meta.url).href

test('control rejects stale selections and only forwards the exact confirmed binding', async () => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-terminal-control-'))
  const cwd = join(home, 'project')
  const stateDir = join(home, '.claude/channels/telegram')
  const key = '-10055/12'
  const sessionId = 'saved-session'
  const confirm = '239ce123-d1c6-4583-988b-490a9b0ab454'
  const frames = []
  const hub = createServer(socket => socket.once('data', bytes => {
    const frame = JSON.parse(bytes.toString())
    frames.push(frame)
    socket.end(JSON.stringify({ op: 'result', id: frame.id, ok: true, result: JSON.stringify({ outcome: 'stopped' }) }) + '\n')
  }))
  try {
    await mkdir(cwd)
    await mkdir(stateDir, { recursive: true })
    await writeFile(join(stateDir, 'bindings.json'), JSON.stringify({ [key]: { dir: cwd, sessionId } }))
    hub.listen(join(stateDir, 'hub.sock'))
    await once(hub, 'listening')
    await execute(process.execPath, ['--input-type=module', '-e', `
      import assert from 'node:assert/strict';
      const { apply } = await import(${JSON.stringify(pluginUrl)});
      const routes = new Map();
      apply({ effect: effect => effect(), connection: { fetch: { register: route => routes.set(route.path, route) } } });
      const selection = ${JSON.stringify({ id: key, session: sessionId, cwd })};
      const body = JSON.stringify({action:'sleep', confirm:${JSON.stringify(confirm)}});
      const route = routes.get('/api/homelab/telegram-live/control');
      async function send(selection, options) {
        const { headers, body } = options;
        const request = new Request('http://localhost' + route.path + '?' + new URLSearchParams(selection), {method:'POST', headers, body});
        return route.fetch(request);
      }
      const headers = {Origin:'http://localhost', 'Content-Type':'application/json'};
      assert.equal((await send(selection, {headers:{'Content-Type':'application/json'}, body})).status, 403);
      assert.equal((await send(selection, {headers, body:'{"action":"delete"}'})).status, 400);
      assert.equal((await send({...selection, session:'different'}, {headers, body})).status, 409);
      const response = await send(selection, {headers, body});
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {outcome:'stopped'});
    `], { env: { ...process.env, HOME: home }, timeout: 5000 })
    assert.deepEqual(frames, [{ key, sessionId, cwd, action: 'sleep', confirm, op: 'terminal-control', id: 1 }])
  } finally {
    await new Promise(resolve => hub.close(resolve))
    await rm(home, { recursive: true, force: true })
  }
})
