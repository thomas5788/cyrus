import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { controlThroughHub, wakeThroughHub } from './hub-wake.js'

const selection = { key: '-10055/12', sessionId: 'saved-session', cwd: '/projects/demo' }

async function withHub(reply, run) {
  const directory = await mkdtemp(join(tmpdir(), 'terminal-wake-'))
  const socketPath = join(directory, 'hub.sock')
  const server = createServer(socket => {
    socket.once('data', request => reply(socket, JSON.parse(request.toString())))
  })
  try {
    server.listen(socketPath)
    await once(server, 'listening')
    await run(socketPath)
  } finally {
    await new Promise(resolve => server.close(resolve))
    await rm(directory, { recursive: true, force: true })
  }
}

test('the local hub must confirm the exact session and folder', async () => {
  await withHub((socket, frame) => {
    const exact = frame.op === 'terminal-wake' && frame.key === selection.key
      && frame.sessionId === selection.sessionId && frame.cwd === selection.cwd
    socket.end(JSON.stringify({ op: 'result', id: frame.id, ok: true, result: exact ? 'starting' : 'changed' }) + '\n')
  }, async socketPath => assert.equal(await wakeThroughHub(socketPath, selection), 'starting'))
})

test('sleep confirmation stays a challenge rather than a completed action', async () => {
  const challenge = { outcome: 'confirm', confirm: '239ce123-d1c6-4583-988b-490a9b0ab454' }
  await withHub((socket, frame) => {
    const reply = frame.op === 'terminal-control' && frame.action === 'sleep' && frame.sessionId === selection.sessionId
      ? challenge : { outcome: 'changed' }
    socket.end(JSON.stringify({ op: 'result', id: frame.id, ok: true, result: JSON.stringify(reply) }) + '\n')
  }, async socketPath => assert.deepEqual(await controlThroughHub(socketPath, { ...selection, action: 'sleep' }), challenge))
})

test('an unconfirmed hub request is not reported as starting', async () => {
  await withHub(socket => socket.end(), async socketPath => {
    await assert.rejects(wakeThroughHub(socketPath, selection), /closed before replying/)
  })
})
