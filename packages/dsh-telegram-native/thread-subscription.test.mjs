import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { consumePage, startThreadSubscription } from './thread-subscription.mjs'

const config = { key: 'support:-100123:42:77', afterMessageId: 50 }
const page = { subscription: config.key, cursor: 3, events: [
  { seq: 1, message_id: 50 }, { seq: 2, message_id: 52 }, { seq: 3, message_id: 53 },
] }

test('old replies advance the cursor without waking the session', async () => {
  const effects = []
  await consumePage({ page, config, cursor: 0,
    deliver: async id => effects.push(['deliver', id]), save: async cursor => effects.push(['save', cursor]) })
  assert.deepEqual(effects, [['save', 1], ['deliver', 52], ['save', 2], ['deliver', 53], ['save', 3]])
})

test('a rejected delivery leaves its event available on restart', async () => {
  let saved = 0
  const save = async cursor => { saved = cursor }
  await assert.rejects(consumePage({ page, config, cursor: saved, save,
    deliver: async () => { throw new Error('DSH unavailable') } }), /DSH unavailable/)
  assert.equal(saved, 1)
  const delivered = []
  await consumePage({ page: { ...page, events: page.events.slice(saved) }, config, cursor: saved, save,
    deliver: async id => delivered.push(id) })
  assert.deepEqual({ delivered, saved }, { delivered: [52, 53], saved: 3 })
})

test('a restarted subscriber resumes from its saved position', async context => {
  const directory = await mkdtemp(join(tmpdir(), 'dsh-telegram-events-'))
  context.after(() => rm(directory, { recursive: true, force: true }))
  const subscription = { ...config, url: 'https://example.test/thread-events',
    credential: 'TEST', cursorPath: join(directory, 'cursor.json'), sessionId: 'target-session' }
  const offsets = []
  const requests = []
  const runs = [new AbortController(), new AbortController()]
  context.mock.method(globalThis, 'fetch', async url => {
    offsets.push(url.searchParams.get('after'))
    if (offsets.length === 1) {
      return Response.json(page)
    }
    runs[offsets.length - 2].abort()
    return Response.json({ subscription: config.key, cursor: 3, events: [] })
  })
  const controller = { prompt: async request => { requests.push(request); return { accepted: true } } }
  const credentials = { resolve: async () => ({ value: 'Bearer test' }) }
  for (const run of runs) {
    await startThreadSubscription({ config: subscription, controller, credentials, signal: run.signal })
  }
  assert.deepEqual({ offsets, requests: requests.map(({ sessionId, requestId }) => [sessionId, requestId]),
    cursor: JSON.parse(await readFile(subscription.cursorPath, 'utf8')).cursor }, {
    offsets: ['0', '3', '3'], requests: [52, 53].map(id => ['target-session', `telegram-event:${config.key}:${id}`]), cursor: 3,
  })
})

test('team reply is admitted to the exact session before the cursor is persisted', async context => {
  const directory = await mkdtemp(join(tmpdir(), 'dsh-team-reply-'))
  context.after(() => rm(directory, { recursive: true, force: true }))
  const abort = new AbortController()
  const replyBinding = { sessionId: 'session-support', chatId: -100123, supporterId: 77,
    allowedSenderIds: [88], afterMessageId: 50 }
  const subscription = { key: 'default:-100123:0:77', afterMessageId: 50, replyBinding,
    sessionId: replyBinding.sessionId, credential: 'TEST', url: 'https://example.test/thread-events',
    cursorPath: join(directory, 'cursor.json') }
  let calls = 0
  context.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.searchParams.get('key'), subscription.key)
    calls++
    if (calls > 1) {
      abort.abort()
      return Response.json({ subscription: subscription.key, cursor: 53, events: [] })
    }
    return Response.json({ subscription: subscription.key, cursor: 53, events: [{ seq: 52, message_id: 52,
      reply: { chatId: -100123, messageId: 52, senderId: 88, text: 'Проверь',
        replyTo: { chatId: -100123, messageId: 49, senderId: 77, text: 'Отчёт' } } }] })
  })
  const delivered = []
  await startThreadSubscription({ config: subscription, signal: abort.signal,
    credentials: { resolve: async () => ({ value: 'Bearer test' }) },
    controller: { prompt: async request => { delivered.push(request); return { accepted: true } } } })
  assert.equal(delivered.length, 1)
  assert.equal(delivered[0].sessionId, 'session-support')
  assert.equal(delivered[0].requestId, 'telegram-team-reply:-100123:52')
  assert.equal(JSON.parse(await readFile(subscription.cursorPath, 'utf8')).cursor, 53)
})

test('team reply cursor advances over filtered group messages without waking the session', async () => {
  const saved = []
  const teamConfig = { ...config, replyBinding: {} }
  const cursor = await consumePage({ page: { subscription: config.key, cursor: 120, events: [] },
    config: teamConfig, cursor: 100, save: async value => saved.push(value),
    deliver: async () => assert.fail('Filtered group message woke session') })
  assert.equal(cursor, 120)
  assert.deepEqual(saved, [120])
})

test('an invalid page has no side effects even if its first event is valid', async () => {
  const unexpected = async () => assert.fail('Invalid page changed delivery state')
  await assert.rejects(consumePage({ page: { ...page, cursor: 4 }, config, cursor: 0,
    deliver: unexpected, save: unexpected }), /Invalid Telegram event page cursor/)
})
