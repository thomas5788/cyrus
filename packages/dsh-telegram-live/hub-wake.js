import { createConnection } from 'node:net'

const REQUEST_ID = 1
const MAX_REPLY_BYTES = 96 * 1024
const WAKE_TIMEOUT_MS = 20_000
const INSPECT_TIMEOUT_MS = 4000
const CONTROL_TIMEOUT_MS = 90_000
const CONTROL_OUTCOMES = new Set(['ready', 'updated', 'sent', 'stopped', 'not-stopped', 'confirm', 'starting', 'changed', 'busy', 'history-unavailable', 'failed'])
const WAKE_OUTCOMES = new Set(['ready', 'starting', 'changed', 'busy', 'history-unavailable', 'failed'])

export async function wakeThroughHub(socketPath, selection) {
  const outcome = await requestHub(socketPath, { ...selection, op: 'terminal-wake' }, WAKE_TIMEOUT_MS)
  if (!WAKE_OUTCOMES.has(outcome)) {
    throw new Error('Invalid terminal wake outcome')
  }
  return outcome
}

export async function controlThroughHub(socketPath, request) {
  const reply = JSON.parse(await requestHub(socketPath, { ...request, op: 'terminal-control' },
    request.action === 'inspect' ? INSPECT_TIMEOUT_MS : CONTROL_TIMEOUT_MS))
  if (!CONTROL_OUTCOMES.has(reply?.outcome)) {
    throw new Error('Invalid terminal control outcome')
  }
  return reply
}

async function requestHub(socketPath, request, timeout) {
  const socket = createConnection(socketPath)
  const deadline = setTimeout(() => socket.destroy(new Error('Terminal hub reply timed out')), timeout)
  socket.once('connect', () => socket.write(JSON.stringify({ ...request, id: REQUEST_ID }) + '\n'))
  try {
    return await readHubReply(socket)
  } finally {
    clearTimeout(deadline)
    socket.destroy()
  }
}

async function readHubReply(socket) {
  let reply = Buffer.alloc(0)
  for await (const chunk of socket) {
    if (reply.length + chunk.length > MAX_REPLY_BYTES) {
      throw new Error('Terminal hub reply exceeds the size limit')
    }
    reply = Buffer.concat([reply, chunk])
    const newline = reply.indexOf(10)
    if (newline !== -1) {
      return parseHubReply(reply.subarray(0, newline).toString('utf8'))
    }
  }
  throw new Error('Terminal hub closed before replying')
}

function parseHubReply(line) {
  const reply = JSON.parse(line)
  if (reply?.op !== 'result' || reply.id !== REQUEST_ID || reply.ok !== true || typeof reply.result !== 'string') {
    throw new Error('Terminal hub did not confirm the request')
  }
  return reply.result
}
