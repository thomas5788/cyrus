import { test, expect } from 'bun:test'
import { EventEmitter } from 'node:events'
import { NativeDshHub, type DshClaim } from '../../../../../apps/claude-plugins/telegram-tmux-channels/src/native-dsh'
// @ts-ignore Host bundle is intentionally dependency-free JavaScript.
import { createBridge } from './bridge.mjs'

const claim: DshClaim = { key: '-100/42', runtime: 'test-runtime', profile: 'test', sessionId: 'exact-session', capability: 'a'.repeat(64) }

test('native hub and Host exchange prompt receipt, passive status, resume and reply over fake wire', async () => {
  const socket = new EventEmitter() as EventEmitter & { write: (frame: string) => void; destroy: () => void }
  const replies: string[] = []
  const inbox: unknown[] = []
  const hub = new NativeDshHub<number>({ binding: key => key === claim.key ? claim : undefined,
    send: (_conn, message) => socket.emit('data', Buffer.from(`${JSON.stringify(message)}\n`)) })
  socket.write = frame => {
    const message = JSON.parse(frame)
    if (message.op === 'dsh-subscribe') {
      hub.subscribe(1, message.claim)
      socket.emit('data', Buffer.from(`${JSON.stringify({ op: 'result', id: 0, ok: true })}\n`))
    } else if (message.op === 'dsh-result') {
      hub.result(1, message)
    } else if (message.op === 'rpc' && hub.key(1) === claim.key) {
      replies.push(message.params.text)
      socket.emit('data', Buffer.from(`${JSON.stringify({ op: 'result', id: message.id, ok: true, result: 'sent, id 1' })}\n`))
    }
  }
  socket.destroy = () => { hub.disconnect(1); socket.emit('close') }
  const bridge = createBridge({ binding: claim, socketPath: '/unused', socketFactory: () => socket,
    controller: {
      prompt: async (request: unknown) => { inbox.push(request); return { accepted: true } },
      state: async () => ({ active: false, running: false, queue: null, pendingInput: [] }),
      resolveAgent: async (sessionId: string) => ({ agent: { session: { id: sessionId } } }),
    },
  })
  socket.emit('connect')
  expect(await hub.request(claim.key, { action: 'prompt', requestId: 'telegram:-100/42:1', mode: 'queue', text: 'hello' })).toBe('accepted')
  expect(inbox).toEqual([{ sessionId: claim.sessionId, requestId: 'telegram:-100/42:1', mode: 'queue', content: [{ type: 'text', text: `<telegram topic="${claim.key}">\nReply to the user with telegram_reply.\nhello\n</telegram>` }] }])
  expect(JSON.parse(await hub.request(claim.key, { action: 'status' })).active).toBe(false)
  expect(await hub.request(claim.key, { action: 'resume' })).toBe('Resumed exact-session')
  expect(await bridge.reply({ session: { id: claim.sessionId } }, 'answer')).toBe('sent, id 1')
  expect(replies).toEqual(['answer'])
  bridge.dispose()
})
