import { createRequire } from 'node:module'
import { readFileSync, realpathSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createRuntime } from './runtime.mjs'
import { startThreadSubscription } from './thread-subscription.mjs'

const runtime = createRequire(join(homedir(), '.local/share/dsh/node_modules/@deepseek-ai/dsh/package.json'))
const { defineTool } = await import(runtime.resolve('@deepseek-ai/dsh-tools'))

const SUBSCRIPTION_FILE = join(homedir(), '.config/dsh-telegram/thread-subscription.json')

export const name = 'homelab-telegram-native'

function readOptional(path) {
  try {
    return readFileSync(path, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') {
      return undefined
    }
    throw error
  }
}
export const inject = ['sessionController', 'agents', 'tools']

export function apply(ctx) {
  const profileContext = ctx.get('profileContext')
  const profile = profileContext?.name
  const profileDir = profileContext?.dir
  if (!profile || !profileDir) {
    throw new Error('Native Telegram requires a DSH launcher profile')
  }
  const runtimeId = createHash('sha256').update(realpathSync(profileDir)).digest('hex').slice(0, 24)
  let refresh = () => {}
  const bridge = createRuntime({ controller: ctx.sessionController,
    identity: { runtime: runtimeId, profile, label: `DSH ${profile}` },
    socketPath: join(homedir(), '.claude/channels/telegram/hub.sock'),
    onBindings: () => refresh(),
  })
  refresh = attachTools(ctx, undefined, bridge)
  attachThreadSubscription(ctx)
}

function attachThreadSubscription(ctx) {
  const raw = process.env.DSH_TELEGRAM_THREAD_SUBSCRIPTION ?? readOptional(SUBSCRIPTION_FILE)
  if (!raw) {
    return
  }
  const credentials = ctx.get('credentials')
  if (!credentials) {
    throw new Error('Telegram thread subscription requires DSH credentials')
  }
  const config = JSON.parse(raw)
  ctx.effect(() => {
    const abort = new AbortController()
    const completion = startThreadSubscription({ config, controller: ctx.sessionController,
      credentials, signal: abort.signal })
    void completion.catch(error => console.error('Telegram thread subscription stopped unexpectedly', error))
    return () => abort.abort()
  })
}

export function attachTools(ctx, binding, bridge) {
  const agents = ctx.agents
  const registrations = new Map()
  let active = true
  function register(agent) {
    const currentBinding = binding ?? bridge.binding(agent.session.id)
    if (!currentBinding || agent.session.id !== currentBinding.sessionId || registrations.has(agent)) {
      return
    }
    const dispose = agent.ctx.effect(() => {
      const disposeFork = agent.ctx.tools.register(defineTool({
        name: 'telegram_fork',
        description: 'Fork the exact bound session at its latest completed turn. Return the child session ID without changing the Telegram binding.',
        parameters: {},
        output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] },
        async execute(_args, exec) {
          if (exec.agent !== agent) {
            throw new Error('Telegram fork requires the owning session')
          }
          const child = await ctx.sessionController.fork({ sessionId: agent.session.id, allowMigration: false })
          return child.sessionId
        },
      }))
      const disposeReply = agent.ctx.tools.register(defineTool({
        name: 'telegram_reply',
        description: 'Reply to this session’s bound Telegram topic. Text only. A failed or timed-out reply may have been sent; do not resend automatically.',
        parameters: { text: { type: 'string', required: true } },
        output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] },
        async execute(args, exec) {
          if (exec.agent !== agent) {
            throw new Error('Telegram reply requires the owning session')
          }
          return bridge.reply(agent, args.text)
        },
      }))
      return () => { disposeReply(); disposeFork() }
    })
    registrations.set(agent, dispose)
  }
  ctx.on('agent/created', ({ agent }) => { register(agent) })
  ctx.on('agent/disposed', ({ agent }) => {
    registrations.get(agent)?.()
    registrations.delete(agent)
  })
  for (const agent of agents.list()) {
    register(agent)
  }
  function refresh() {
    if (!active) {
      return
    }
    for (const [agent, dispose] of registrations) {
      if (!binding && !bridge.binding(agent.session.id)) {
        dispose()
        registrations.delete(agent)
      }
    }
    for (const agent of agents.list()) {
      register(agent)
    }
  }
  ctx.effect(() => () => {
    active = false
    bridge.dispose()
    for (const dispose of registrations.values()) {
      dispose()
    }
    registrations.clear()
  })
  return refresh
}
