import { connect } from 'node:net'

const MAX_FRAME_BYTES = 64 * 1024
const RPC_TIMEOUT_MS = 10_000
const MAX_TEXT_BYTES = 16 * 1024

export function validateBinding(binding) {
  if (!binding || !['key', 'runtime', 'profile', 'sessionId', 'capability'].every(key => typeof binding[key] === 'string' && binding[key])) {
    throw new Error('Explicit native Telegram binding required')
  }
  if (!/^[a-f0-9]{64}$/.test(binding.capability)) {
    throw new Error('Invalid native Telegram capability')
  }
}

export async function executeCommand(controller, binding, command, signal) {
  if (command.action === 'prompt') {
    if (typeof command.requestId !== 'string' || !command.requestId || !['queue', 'steer'].includes(command.mode)
      || typeof command.text !== 'string' || !command.text.trim() || Buffer.byteLength(command.text) > MAX_TEXT_BYTES) {
      throw new Error('Invalid native prompt')
    }
    const receipt = await controller.prompt({ sessionId: binding.sessionId, requestId: command.requestId,
      mode: command.mode, content: [{ type: 'text', text: `<telegram topic="${binding.key}">\nReply to the user with telegram_reply.\n${command.text}\n</telegram>` }] }, signal)
    if (receipt.accepted !== true) {
      throw new Error('Prompt was not accepted')
    }
    return 'accepted'
  }
  if (command.action === 'status') {
    const state = await controller.state({ sessionId: binding.sessionId }, signal)
    return JSON.stringify({ sessionId: binding.sessionId, active: state.active, running: state.running,
      queued: state.queue?.length ?? null, pendingInput: state.pendingInput.length })
  }
  if (command.action === 'resume') {
    const result = await controller.resolveAgent(binding.sessionId)
    if (result.error || result.agent?.session.id !== binding.sessionId) {
      throw new Error('Exact native session could not be resumed')
    }
    return `Resumed ${binding.sessionId}`
  }
  if (command.action === 'fork') {
    const child = await controller.fork({ sessionId: binding.sessionId, allowMigration: false })
    return JSON.stringify({ sessionId: child.sessionId })
  }
  throw new Error('Unsupported native command')
}

export function createBridge({ controller, binding, socketPath, socketFactory = connect, onError = console.error, onDisconnect = () => {}, onReady = () => {} }) {
  validateBinding(binding)
  const abort = new AbortController()
  const pending = new Map()
  let sequence = 0
  let buffer = ''
  let subscribed = false
  let disposed = false
  const socket = socketFactory({ path: socketPath })
  const send = message => socket.write(`${JSON.stringify(message)}\n`)
  socket.on('connect', () => send({ op: 'dsh-subscribe', claim: binding }))
  socket.on('data', chunk => {
    buffer += chunk.toString()
    if (Buffer.byteLength(buffer) > MAX_FRAME_BYTES) {
      socket.destroy(new Error('Native frame limit exceeded'))
      return
    }
    let newline
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline)
      buffer = buffer.slice(newline + 1)
      let message
      try {
        message = JSON.parse(line)
      } catch (error) {
        socket.destroy(error)
        return
      }
      if (message.op === 'result' && message.id === 0) {
        subscribed = message.ok === true
        if (!subscribed) {
          socket.destroy(new Error('Native subscription rejected'))
        } else {
          onReady()
        }
      } else if (message.op === 'result') {
        const request = pending.get(message.id)
        if (request) {
          clearTimeout(request.timer)
          pending.delete(message.id)
          if (message.ok) {
            request.resolve(message.result)
          } else {
            request.reject(new Error('Telegram reply failed'))
          }
        }
      } else if (message.op === 'dsh-command' && subscribed) {
        if (typeof message.id !== 'string' || !message.command || typeof message.command !== 'object') {
          socket.destroy(new Error('Malformed native command'))
          return
        }
        void executeCommand(controller, binding, message.command, abort.signal).then(
          result => send({ op: 'dsh-result', id: message.id, ok: true, result }),
          error => {
            onError(error)
            send({ op: 'dsh-result', id: message.id, ok: false })
          },
        )
      }
    }
  })
  socket.on('error', onError)
  socket.on('close', () => {
    subscribed = false
    abort.abort()
    for (const request of pending.values()) {
      clearTimeout(request.timer)
      request.reject(new Error('Native bridge disconnected; reply outcome is unknown'))
    }
    pending.clear()
    if (!disposed) {
      onDisconnect()
    }
  })
  return {
    ready: () => subscribed,
    reply(agent, text) {
      if (agent.session.id !== binding.sessionId || !subscribed || typeof text !== 'string' || !text.trim() || Buffer.byteLength(text) > MAX_TEXT_BYTES) {
        return Promise.reject(new Error('Telegram reply requires the exact connected session'))
      }
      const id = ++sequence
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id)
          reject(new Error('Telegram reply timed out; outcome is unknown'))
        }, RPC_TIMEOUT_MS)
        pending.set(id, { resolve, reject, timer })
        send({ op: 'rpc', id, method: 'reply', params: { text } })
      })
    },
    dispose() {
      disposed = true
      abort.abort()
      socket.destroy()
    },
  }
}
