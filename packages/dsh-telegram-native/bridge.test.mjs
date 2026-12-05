import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { createBridge, executeCommand } from './bridge.mjs'

const binding = { key: '-100/42', runtime: 'host-a', profile: 'default', sessionId: 'session-a', capability: 'a'.repeat(64) }

class FakeSocket extends EventEmitter {
  sent = []
  write(text) { this.sent.push(JSON.parse(text)) }
  destroy() { this.emit('close') }
  receive(message) { this.emit('data', Buffer.from(`${JSON.stringify(message)}\n`)) }
}

function fixture(controller = {}) {
  const socket = new FakeSocket()
  const errors = []
  const bridge = createBridge({ controller, binding, socketPath: '/unused', socketFactory: () => socket, onError: error => errors.push(error) })
  socket.emit('connect')
  socket.receive({ op: 'result', id: 0, ok: true })
  return { bridge, socket, errors }
}

test('prompt acknowledges admission only after the controller accepts', async () => {
  let accept
  let request
  const { bridge, socket } = fixture({ prompt: input => { request = input; return new Promise(resolve => { accept = resolve }) } })
  socket.receive({ op: 'dsh-command', id: 'd1', command: { action: 'prompt', requestId: 'tg:42', mode: 'queue', text: 'hello' } })
  assert.equal(socket.sent.length, 1)
  assert.equal(request.sessionId, binding.sessionId)
  assert.equal(request.requestId, 'tg:42')
  accept({ accepted: true })
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(socket.sent[1], { op: 'dsh-result', id: 'd1', ok: true, result: 'accepted' })
  bridge.dispose()
})

test('a rejected prompt produces a negative receipt', async () => {
  const { bridge, socket } = fixture({ prompt: async () => { throw new Error('no') } })
  socket.receive({ op: 'dsh-command', id: 'd1', command: { action: 'prompt', requestId: 'tg:42', mode: 'steer', text: 'hello' } })
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(socket.sent[1], { op: 'dsh-result', id: 'd1', ok: false })
  bridge.dispose()
})

test('status stays passive and exposes bounded counts', async () => {
  const result = await executeCommand({ state: async request => {
    assert.equal(request.sessionId, binding.sessionId)
    return { active: false, running: false, queue: null, pendingInput: [] }
  } }, binding, { action: 'status' }, new AbortController().signal)
  assert.deepEqual(JSON.parse(result), { sessionId: binding.sessionId, active: false, running: false, queued: null, pendingInput: 0 })
})

test('resume resolves exactly the existing session', async () => {
  const result = await executeCommand({ resolveAgent: async id => ({ agent: { session: { id } } }) }, binding, { action: 'resume' })
  assert.equal(result, 'Resumed session-a')
})

test('resume rejects a different returned session', async () => {
  await assert.rejects(executeCommand({ resolveAgent: async () => ({ agent: { session: { id: 'other' } } }) }, binding, { action: 'resume' }), /Exact native/)
})

test('fork returns the actual child without changing the binding', async () => {
  const result = await executeCommand({ fork: async request => {
    assert.deepEqual(request, { sessionId: binding.sessionId, allowMigration: false })
    return { sessionId: 'child-id' }
  } }, binding, { action: 'fork' })
  assert.equal(JSON.parse(result).sessionId, 'child-id')
  assert.equal(binding.sessionId, 'session-a')
})

test('reply rejects another agent sharing the same project', async () => {
  const { bridge, socket } = fixture()
  await assert.rejects(bridge.reply({ session: { id: 'other' } }, 'hello'), /exact connected/)
  assert.equal(socket.sent.length, 1)
  bridge.dispose()
})

test('reply uses existing hub RPC and waits for its result', async () => {
  const { bridge, socket } = fixture()
  const result = bridge.reply({ session: { id: binding.sessionId } }, 'hello')
  assert.deepEqual(socket.sent[1], { op: 'rpc', id: 1, method: 'reply', params: { text: 'hello' } })
  socket.receive({ op: 'result', id: 1, ok: true, result: 'sent, id 42' })
  assert.equal(await result, 'sent, id 42')
  bridge.dispose()
})

test('disconnect rejects an uncertain reply without sending again', async () => {
  const { bridge, socket } = fixture()
  const result = bridge.reply({ session: { id: binding.sessionId } }, 'hello')
  bridge.dispose()
  await assert.rejects(result, /outcome is unknown/)
  assert.equal(socket.sent.length, 2)
})
