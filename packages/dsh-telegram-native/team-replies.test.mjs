import assert from 'node:assert/strict'
import test from 'node:test'
import { selectTeamReply } from './team-replies.mjs'

const binding = { sessionId: 'session-exact', chatId: -1003752744831, supporterId: 955587297,
  allowedSenderIds: [239011763, 1220362133], afterMessageId: 8075 }
const event = { chatId: binding.chatId, messageId: 8076, senderId: 239011763, text: 'Проверь и сначала согласуй тут',
  replyTo: { chatId: binding.chatId, messageId: 8075, senderId: binding.supporterId, text: 'Отчёт саппортера' } }

test('team reply preserves original context and exact session independent of title', () => {
  const request = selectTeamReply(binding, event)
  assert.equal(request.sessionId, 'session-exact')
  assert.equal(request.mode, 'queue')
  assert.equal(request.requestId, 'telegram-team-reply:-1003752744831:8076')
  assert.match(request.content[0].text, /Отчёт саппортера/)
  assert.match(request.content[0].text, /https:\/\/t.me\/c\/3752744831\/8076/)
})

for (const [label, overrides] of [
  ['another chat', { chatId: -100111 }],
  ['unauthorized author', { senderId: 777 }],
  ['old message', { messageId: 8075 }],
  ['ordinary group message', { replyTo: undefined }],
  ['reply to another person', { replyTo: { ...event.replyTo, senderId: 777 } }],
  ['cross-chat reply', { replyTo: { ...event.replyTo, chatId: -100111 } }],
]) {
  test(`${label} does not reach the session`, () => {
    assert.equal(selectTeamReply(binding, { ...event, ...overrides }), undefined)
  })
}
