import { connect } from 'node:net'
import { createBridge } from './bridge.mjs'

const RECONNECT_MS = 2_000
const MAX_FRAME_BYTES = 256 * 1024
const MAX_SESSIONS = 30

export async function executeRuntimeCommand(controller, command, signal) {
  if (typeof command.cwd !== 'string' || !command.cwd.startsWith('/')) {
    throw new Error('DSH workspace is required')
  }
  if (command.action === 'list') {
    const value = await controller.list({}, signal)
    return JSON.stringify(value.items.filter(item => item.cwd === command.cwd && item.origin !== 'subagent')
      .slice(0, MAX_SESSIONS).map(item => ({ sessionId: item.sessionId, cwd: item.cwd,
        title: item.projections?.title ?? item.sessionId.slice(0, 8) })))
  }
  if (command.action === 'create' && typeof command.sessionId === 'string') {
    return JSON.stringify(await controller.create({ cwd: command.cwd, sessionId: command.sessionId }))
  }
  throw new Error('Unsupported DSH runtime command')
}

export function createRuntime({ controller, identity, socketPath, onBindings, onError = console.error,
  socketFactory = connect, reconnectMs = RECONNECT_MS }) {
  const bridges = new Map()
  let socket
  let timer
  let stopped = false
  let abort

  function replaceBindings(bindings) {
    const seen = new Set()
    for (const binding of bindings) {
      if (binding.runtime !== identity.runtime || binding.profile !== identity.profile || seen.has(binding.sessionId)) {
        throw new Error('Invalid or duplicate runtime binding')
      }
      seen.add(binding.sessionId)
    }
    for (const [sessionId, entry] of bridges) {
      const replacement = bindings.find(binding => binding.sessionId === sessionId)
      if (!replacement || JSON.stringify(replacement) !== JSON.stringify(entry.binding)) {
        entry.bridge.dispose()
        bridges.delete(sessionId)
      }
    }
    for (const binding of bindings) {
      if (!bridges.has(binding.sessionId)) {
        bridges.set(binding.sessionId, { binding, bridge: createBridge({ controller, binding, socketPath, socketFactory, onError,
          onReady: () => onBindings([...bridges.values()].map(value => value.binding)),
          onDisconnect: () => {
            if (!stopped && !socket.destroyed) {
              socket.destroy()
            }
          },
        }) })
      }
    }
    onBindings([...bridges.values()].map(value => value.binding))
  }

  function open() {
    let buffer = ''
    abort = new AbortController()
    const signal = abort.signal
    const connection = socketFactory({ path: socketPath })
    socket = connection
    const send = message => connection.write(`${JSON.stringify(message)}\n`)
    connection.on('connect', () => send({ op: 'dsh-runtime', runtime: identity }))
    connection.on('data', chunk => {
      buffer += chunk.toString()
      if (Buffer.byteLength(buffer) > MAX_FRAME_BYTES) {
        connection.destroy(new Error('DSH runtime frame limit exceeded'))
        return
      }
      let newline
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, newline)
        buffer = buffer.slice(newline + 1)
        let message
        try {
          message = JSON.parse(line)
          if (message.op === 'dsh-bindings') {
            replaceBindings(message.bindings)
          }
        } catch (error) {
          connection.destroy(error)
          return
        }
        if (message.op === 'dsh-runtime-command' && typeof message.id === 'string') {
          void executeRuntimeCommand(controller, message.command, signal).then(
            result => { if (!connection.destroyed) { send({ op: 'dsh-runtime-result', id: message.id, ok: true, result }) } },
            error => {
              onError(error)
              if (!connection.destroyed) { send({ op: 'dsh-runtime-result', id: message.id, ok: false }) }
            },
          )
        }
      }
    })
    connection.on('error', error => {
      if (error.code !== 'ENOENT' && error.code !== 'ECONNREFUSED') {
        onError(error)
      }
    })
    connection.on('close', () => {
      abort.abort()
      replaceBindings([])
      if (!stopped) {
        timer = setTimeout(open, reconnectMs)
        timer.unref?.()
      }
    })
  }

  open()
  return {
    binding: sessionId => {
      const entry = bridges.get(sessionId)
      return entry?.bridge.ready() ? entry.binding : undefined
    },
    reply: (agent, text) => {
      const entry = bridges.get(agent.session.id)
      if (!entry) {
        return Promise.reject(new Error('This session has no Telegram binding'))
      }
      return entry.bridge.reply(agent, text)
    },
    dispose() {
      stopped = true
      clearTimeout(timer)
      abort?.abort()
      socket?.destroy()
      replaceBindings([])
    },
  }
}
