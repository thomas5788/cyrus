import { readFile } from 'node:fs/promises'

export async function readReplyBinding({ configPath, sourcePath }) {
  const config = await optionalJson(configPath)
  if (!config?.replyBinding) {
    return []
  }
  const binding = config.replyBinding
  const sources = await optionalJson(sourcePath)
  const source = sources?.find(candidate => candidate.key === config.key)
  const cursor = await optionalJson(config.cursorPath)
  const sourceMatches = source?.chat_id === binding.chatId && source?.supporter_id === binding.supporterId
    && source?.after_message_id === binding.afterMessageId
    && JSON.stringify(source?.allowed_sender_ids) === JSON.stringify(binding.allowedSenderIds)
  const cursorMatches = cursor?.key === config.key && cursor?.sessionId === config.sessionId
  return [{ key: config.key, sessionId: config.sessionId, chatId: binding.chatId,
    chatLabel: config.display?.chatLabel ?? String(binding.chatId),
    sessionLabel: config.display?.sessionLabel ?? config.sessionId,
    senderLabels: binding.allowedSenderIds.map(id => config.display?.senderLabels?.[id] ?? String(id)),
    supporterId: binding.supporterId, allowedSenderIds: binding.allowedSenderIds,
    afterMessageId: config.afterMessageId, cursor: cursorMatches ? cursor.cursor : null,
    configuration: sourceMatches ? 'matched' : 'mismatch',
    mode: 'team-replies',
    url: `https://t.me/c/${String(binding.chatId).slice(4)}/${config.afterMessageId}` }]
}

async function optionalJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') {
      return undefined
    }
    throw error
  }
}
