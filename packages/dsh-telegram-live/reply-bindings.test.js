import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { readReplyBinding } from './reply-bindings.js'

test('binding view exposes routing and cursor without credentials or endpoint', async context => {
  const directory = await mkdtemp(join(tmpdir(), 'reply-binding-view-'))
  context.after(() => rm(directory, { recursive: true, force: true }))
  const configPath = join(directory, 'config.json')
  const sourcePath = join(directory, 'source.json')
  const cursorPath = join(directory, 'cursor.json')
  const binding = { chatId: -100123, supporterId: 77, allowedSenderIds: [88], afterMessageId: 50 }
  await writeFile(configPath, JSON.stringify({ key: 'test', sessionId: 'session-one', afterMessageId: 50,
    cursorPath, credentialFile: '/private/auth', url: 'http://private', replyBinding: binding }))
  await writeFile(sourcePath, JSON.stringify([{ key: 'test', chat_id: -100123, supporter_id: 77,
    allowed_sender_ids: [88], after_message_id: 50 }]))
  await writeFile(cursorPath, JSON.stringify({ key: 'test', sessionId: 'session-one', cursor: 55 }))
  const [view] = await readReplyBinding({ configPath, sourcePath })
  assert.equal(view.configuration, 'matched')
  assert.equal(view.cursor, 55)
  assert.equal(view.sessionId, 'session-one')
  assert.equal(JSON.stringify(view).includes('private'), false)
})
