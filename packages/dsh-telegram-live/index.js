import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { readTerminalBinding, readTopics, tmux } from './inventory.js'
import { controlThroughHub, wakeThroughHub } from './hub-wake.js'
import { MAX_INPUT, terminalKey, terminalScreen, tmuxKey } from './terminal-input.js'
import { readReplyBinding } from './reply-bindings.js'

export const inject = ['connection']
const API = '/api/homelab/telegram-live'
const STATE_DIR = join(homedir(), '.claude', 'channels', 'telegram')
const CONTROL_KEYS = new Set(['Enter', 'Escape', 'Up', 'Down', 'Left', 'Right', 'Backspace', 'Tab', 'C-c'])
const MAX_BODY_BYTES = 6 * MAX_INPUT + 64
const NO_CACHE = { 'Cache-Control': 'no-store' }
const HUB_SOCKET = join(STATE_DIR, 'hub.sock')
const ACTION_STATUS = { ready: 200, updated: 200, sent: 200, stopped: 200, confirm: 409, 'not-stopped': 409,
  starting: 202, changed: 409, busy: 409, 'history-unavailable': 409, failed: 503 }
const TERMINAL_ACTIONS = new Set(['inspect', 'sleep', 'interrupt', 'restart', 'pin', 'unpin', 'model', 'compact', 'now'])
const ACTION_BODY_LIMIT = 512
const CONFIRM_TOKEN = /^[0-9a-f-]{36}$/i

export function apply(ctx) {
  register(ctx, '/reply-bindings', 'GET', async () => Response.json(await readReplyBinding({
    configPath: join(homedir(), '.config/dsh-telegram/thread-subscription.json'),
    sourcePath: join(homedir(), '.config/telegram-personal-mcp/reply-subscriptions.json'),
  }), { headers: NO_CACHE }))
  register(ctx, '/topics', 'GET', async () => {
    const topics = await readTopics(STATE_DIR)
    return Response.json(topics.map(({ pane, ...topic }) => ({ ...topic, live: Boolean(pane) })), { headers: NO_CACHE })
  })
  registerAsset(ctx, '/xterm.mjs', '@xterm/xterm/lib/xterm.mjs', 'text/javascript')
  registerAsset(ctx, '/xterm.css', '@xterm/xterm/css/xterm.css', 'text/css')
  register(ctx, '/screen', 'GET', async request => {
    const topic = await currentTopic(new URL(request.url).searchParams)
    if (!topic) {
      return unavailable()
    }
    const { stdout } = await tmux(['display-message', '-p', '-t', topic.pane,
      '#{pane_width} #{pane_height} #{cursor_x} #{cursor_y}', ';', 'capture-pane', '-ep', '-t', topic.pane])
    const boundary = stdout.indexOf('\n')
    const [cols, rows, cursorX, cursorY] = stdout.slice(0, boundary).split(' ').map(Number)
    if (boundary < 0 || ![cols, rows, cursorX, cursorY].every(Number.isSafeInteger)
        || cols < 1 || cols > 500 || rows < 1 || rows > 300 || cursorX < 0 || cursorY < 0) {
      throw new Error('Invalid tmux terminal geometry')
    }
    return Response.json({ screen: terminalScreen(stdout.slice(boundary + 1)), cols, rows, cursorX, cursorY }, { headers: NO_CACHE })
  })
  register(ctx, '/input', 'POST', sendInput)
  register(ctx, '/wake', 'POST', wakeTopic)
  register(ctx, '/control', 'POST', controlTopic)
}

async function wakeTopic(request) {
  if (!isBrowserJson(request)) {
    return new Response(null, { status: 403 })
  }
  const selection = await readSelection(request.url)
  return actionResponse({ outcome: selection ? await wakeThroughHub(HUB_SOCKET, selection) : 'changed' })
}

async function controlTopic(request) {
  if (!isBrowserJson(request)) {
    return new Response(null, { status: 403 })
  }
  const input = await request.text()
  if (Buffer.byteLength(input) > ACTION_BODY_LIMIT) {
    return new Response(null, { status: 413 })
  }
  const command = parseControlBody(input)
  if (!command || !TERMINAL_ACTIONS.has(command.action) || (command.confirm !== undefined && !validConfirmation(command))) {
    return new Response(null, { status: 400 })
  }
  const selection = await readSelection(request.url)
  const { action, confirm } = command
  return actionResponse(selection ? await controlThroughHub(HUB_SOCKET, { ...selection, action, confirm }) : { outcome: 'changed' })
}

function parseControlBody(input) {
  try {
    return JSON.parse(input)
  } catch (error) {
    if (error instanceof SyntaxError) {
      return undefined
    }
    throw error
  }
}

function validConfirmation({ action, confirm }) {
  return (action === 'sleep' || action === 'restart') && typeof confirm === 'string' && CONFIRM_TOKEN.test(confirm)
}

function readSelection(url) {
  const params = new URL(url).searchParams
  return readTerminalBinding(STATE_DIR, { id: params.get('id'), sessionId: params.get('session'), cwd: params.get('cwd') })
}

function actionResponse(reply) {
  return Response.json(reply, { status: ACTION_STATUS[reply.outcome], headers: NO_CACHE })
}

function isBrowserJson(request) {
  return Boolean(request.headers.get('origin')) && request.headers.get('content-type') === 'application/json'
}

async function sendInput(request) {
  if (!isBrowserJson(request)) {
    return new Response(null, { status: 403 })
  }
  const body = await request.text()
  if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
    return new Response(null, { status: 413 })
  }
  const input = JSON.parse(body)
  const key = terminalKey(input?.terminal)
  const args = key ? ['--', key] : keyArguments(input?.terminal === undefined ? input : { text: input.terminal })
  if (!args) {
    return new Response(null, { status: 400 })
  }
  const topic = await currentTopic(new URL(request.url).searchParams)
  if (!topic) {
    return unavailable()
  }
  const delivered = await sendToAgent(topic, args)
  return delivered ? new Response(null, { status: 204, headers: NO_CACHE }) : unavailable()
}

function keyArguments(input) {
  if (input?.key === undefined && typeof input?.text === 'string' && input.text.length > 0 && input.text.length <= MAX_INPUT
      && !/[\x00-\x1f\x7f]/.test(input.text)) {
    return ['-H', '--', ...Array.from(Buffer.from(input.text), byte => byte.toString(16).padStart(2, '0'))]
  }
  if (input?.text === undefined && CONTROL_KEYS.has(input?.key)) {
    return ['--', tmuxKey(input.key)]
  }
}

async function sendToAgent(topic, args) {
  // Только числовой pane ID, разрешённые имена агентов и hex-байты попадают в строку команды tmux.
  const guard = '#{&&:#{==:#{pane_dead},0},#{==:#{pane_current_command},' + topic.agent + '}}'
  const command = ['send-keys', '-t', topic.pane, ...args].join(' ')
  const { stdout } = await tmux(['if-shell', '-F', '-t', topic.pane, guard, command, 'display-message -p rejected'])
  return stdout.trim() !== 'rejected'
}

async function currentTopic(params) {
  const topics = await readTopics(STATE_DIR)
  return topics.find(topic => topic.pane && matchesSelection(topic, params))
}

function matchesSelection(topic, params) {
  return topic.id === params.get('id') && topic.sessionId === params.get('session')
}

function unavailable() {
  return new Response('Terminal is no longer available', { status: 409, headers: NO_CACHE })
}

function registerAsset(ctx, suffix, modulePath, contentType) {
  const source = new URL(import.meta.resolve(modulePath))
  register(ctx, suffix, 'GET', async () => new Response(await readFile(source), {
    headers: { ...NO_CACHE, 'Content-Type': contentType, 'X-Content-Type-Options': 'nosniff' },
  }))
}

function register(ctx, suffix, method, handler) {
  ctx.effect(() => ctx.connection.fetch.register({
    path: API + suffix,
    methods: [method],
    requestBody: 'buffered',
    async fetch(request) {
      try {
        return await handler(request)
      } catch (error) {
        if (error instanceof SyntaxError && suffix === '/input') {
          return new Response(null, { status: 400 })
        }
        ctx.logger.error(error)
        return new Response('Telegram terminal unavailable', { status: 503, headers: NO_CACHE })
      }
    },
  }))
}
