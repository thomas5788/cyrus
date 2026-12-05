import { test } from 'node:test'
import assert from 'node:assert/strict'
import { attachTools } from './index.mjs'

function scope() {
  const tools = new Map()
  const effects = new Set()
  return {
    tools: { register: definition => { tools.set(definition.name, definition); return () => tools.delete(definition.name) } },
    effect: callback => {
      const cleanup = callback()
      effects.add(cleanup)
      return () => { if (effects.delete(cleanup)) { cleanup() } }
    },
    definitions: tools,
    dispose: () => { for (const cleanup of effects) { cleanup() }; effects.clear() },
  }
}

test('tools belong only to exact agent and unload removes both tools', async () => {
  const owner = { session: { id: 'bound' }, ctx: scope() }
  const sibling = { session: { id: 'other' }, ctx: scope() }
  const listeners = new Map()
  let disposed = false
  const ctx = { ...scope(), agents: { list: () => [owner, sibling] },
    on: (event, listener) => listeners.set(event, listener),
    sessionController: { fork: async () => ({ sessionId: 'actual-child' }) },
  }
  attachTools(ctx, { sessionId: 'bound' }, { reply: async () => 'sent', dispose: () => { disposed = true } })
  assert.equal(sibling.ctx.definitions.size, 0)
  const reply = owner.ctx.definitions.get('telegram_reply')
  assert.equal(await reply.execute({ text: 'hello' }, { agent: owner }), 'sent')
  await assert.rejects(reply.execute({ text: 'hello' }, { agent: sibling }), /owning session/)
  assert.equal(await owner.ctx.definitions.get('telegram_fork').execute({}, { agent: owner }), 'actual-child')
  ctx.dispose()
  assert.equal(owner.ctx.definitions.size, 0)
  assert.equal(disposed, true)
})

test('runtime binding updates install and revoke session tools', () => {
  const owner = { session: { id: 'bound' }, ctx: scope() }
  let connected = false
  const ctx = { ...scope(), agents: { list: () => [owner] }, on: () => {} }
  const refresh = attachTools(ctx, undefined, {
    binding: id => connected && id === 'bound' ? { sessionId: id } : undefined,
    dispose: () => {},
  })
  assert.equal(owner.ctx.definitions.size, 0)
  connected = true
  refresh()
  assert.equal(owner.ctx.definitions.size, 2)
  connected = false
  refresh()
  assert.equal(owner.ctx.definitions.size, 0)
  ctx.dispose()
})

test('binding refresh does not access an inactive plugin context', () => {
  const owner = { session: { id: 'bound' }, ctx: scope() }
  let contextActive = true
  const ctx = { ...scope(), on: () => {} }
  Object.defineProperty(ctx, 'agents', { get: () => {
    if (!contextActive) {
      throw new Error('inactive context')
    }
    return { list: () => [owner] }
  } })
  const refresh = attachTools(ctx, undefined, {
    binding: id => id === 'bound' ? { sessionId: id } : undefined,
    dispose: () => {},
  })
  contextActive = false
  assert.doesNotThrow(refresh)
  ctx.dispose()
  assert.doesNotThrow(refresh)
})
