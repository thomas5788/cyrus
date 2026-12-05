import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:net'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { createRuntime, executeRuntimeCommand } from './runtime.mjs'

const identity = { runtime: 'web-runtime', profile: 'web', label: 'DSH Web' }
const binding = { ...identity, key: '-100/42', sessionId: 'existing', capability: 'a'.repeat(64) }

test('session picker includes only ordinary sessions in the requested workspace', async () => {
  const controller = { list: async () => ({ items: [
    { sessionId: 'existing', cwd: '/project', projections: { title: 'Work' } },
    { sessionId: 'other', cwd: '/other' },
    { sessionId: 'child', cwd: '/project', origin: 'subagent' },
  ] }) }
  const result = await executeRuntimeCommand(controller, { action: 'list', cwd: '/project' }, new AbortController().signal)
  assert.deepEqual(JSON.parse(result), [{ sessionId: 'existing', cwd: '/project', title: 'Work' }])
})

test('runtime discovers hub, receives authority, routes a prompt and restores after disconnect', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'dsh-runtime-'))
  const socketPath = join(directory, 'hub.sock')
  const sockets = new Set()
  const frames = []
  let registered
  let subscribed
  let admission
  const registration = () => new Promise(resolve => { registered = resolve })
  const subscription = () => new Promise(resolve => { subscribed = resolve })
  const controller = { prompt: async request => {
    admission = request
    return { accepted: true }
  } }
  const server = createServer(socket => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
    let buffer = ''
    socket.on('data', chunk => {
      buffer += chunk
      let newline
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const message = JSON.parse(buffer.slice(0, newline))
        buffer = buffer.slice(newline + 1)
        frames.push(message)
        if (message.op === 'dsh-runtime') {
          socket.write(JSON.stringify({ op: 'dsh-bindings', bindings: [binding] }) + '\n')
          registered(socket)
        }
        if (message.op === 'dsh-subscribe') {
          socket.write(JSON.stringify({ op: 'result', id: 0, ok: true }) + '\n')
          subscribed(socket)
        }
        if (message.op === 'rpc') {
          socket.write(JSON.stringify({ op: 'result', id: message.id, ok: true, result: 'sent' }) + '\n')
        }
      }
    })
  })
  server.listen(socketPath)
  await once(server, 'listening')
  let ready
  const readiness = () => new Promise(resolve => { ready = resolve })
  let runtime
  t.after(async () => {
    runtime?.dispose()
    for (const socket of sockets) { socket.destroy() }
    await new Promise(resolve => server.close(resolve))
    rmSync(directory, { recursive: true, force: true })
  })
  const firstRegistration = registration()
  const firstSubscription = subscription()
  const firstReady = readiness()
  runtime = createRuntime({ controller, identity, socketPath,
    onBindings: () => { if (runtime?.binding('existing')) { ready() } }, reconnectMs: 5 })
  const control = await firstRegistration
  const session = await firstSubscription
  await firstReady
  assert.equal(await runtime.reply({ session: { id: 'existing' } }, 'hello'), 'sent')
  await assert.rejects(runtime.reply({ session: { id: 'sibling' } }, 'leak'), /no Telegram/)
  const received = once(session, 'data')
  session.write(JSON.stringify({ op: 'dsh-command', id: 'prompt', command: {
    action: 'prompt', mode: 'queue', requestId: 'telegram:42', text: 'work',
  } }) + '\n')
  await received
  assert.equal(admission.sessionId, 'existing')
  assert.equal(admission.requestId, 'telegram:42')
  const secondRegistration = registration()
  const secondSubscription = subscription()
  const secondReady = readiness()
  control.destroy()
  await secondRegistration
  await secondSubscription
  await secondReady
  assert.equal(await runtime.reply({ session: { id: 'existing' } }, 'restored'), 'sent')
  assert.equal(frames.filter(frame => frame.op === 'dsh-command').length, 0)
})
