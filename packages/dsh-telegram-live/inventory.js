import { execFile } from 'node:child_process'
import { readFile, stat } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { promisify } from 'node:util'
import { projectRoot } from './projects.js'

const execute = promisify(execFile)
const AGENTS_SESSION = '=agents:'
const HUB_KEY = /^(?:dm:([0-9]+)|(-?[0-9]+)(?:[/]([0-9]+))?)$/
const PANE_ID = /^%[0-9]+$/
const PANE_FORMAT = '#{window_name}	#{pane_id}	#{pane_active}	#{pane_dead}	#{pane_current_command}	#{pane_current_path}'
const TAB = '	'
const COMMAND_LIMIT = 3000
const TERMINAL_AGENTS = new Set(['claude', 'codex'])

export async function readTopics(stateDir) {
  const [bindings, chats, panes] = await Promise.all([
    readRegistry(join(stateDir, 'bindings.json')),
    readRegistry(join(stateDir, 'known-chats.json')),
    activePanes(),
  ])
  const directories = [...new Set(Object.values(bindings).filter(isTerminalBinding).map(binding => binding.dir))]
  const roots = new Map()
  await Promise.all(directories.map(async directory => {
    if (await workingDirectoryExists(directory)) {
      roots.set(directory, await projectRoot(directory))
    }
  }))
  const available = Object.fromEntries(Object.entries(bindings).filter(([, binding]) => roots.has(binding?.dir)))
  return projectTopics({ bindings: available, chats, panes, roots })
}

export async function readTerminalBinding(stateDir, { id, sessionId, cwd }) {
  if (!id || !HUB_KEY.test(id) || !sessionId || !cwd) {
    return undefined
  }
  const bindings = await readRegistry(join(stateDir, 'bindings.json'))
  const binding = bindings[id]
  if (isTerminalBinding(binding) && binding.sessionId === sessionId && binding.dir === cwd && await workingDirectoryExists(cwd)) {
    return { key: id, sessionId, cwd }
  }
}

async function workingDirectoryExists(directory) {
  try {
    return (await stat(directory)).isDirectory()
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      return false
    }
    throw error
  }
}

export function projectTopics({ bindings, chats, panes, roots = new Map() }) {
  const topics = []
  for (const [id, binding] of Object.entries(bindings)) {
    const key = HUB_KEY.exec(id)
    if (!key || !isTerminalBinding(binding)) {
      continue
    }
    topics.push(projectTopic({ key, binding, chats, panes, root: roots.get(binding.dir) ?? binding.dir }))
  }
  return topics.sort((left, right) => Number(Boolean(right.pane)) - Number(Boolean(left.pane))
    || left.title.localeCompare(right.title) || left.id.localeCompare(right.id))
}

function isTerminalBinding(binding) {
  return binding && !binding.dsh && typeof binding.dir === 'string' && binding.dir.startsWith('/')
    && typeof binding.sessionId === 'string' && binding.sessionId && TERMINAL_AGENTS.has(binding.agent ?? 'claude')
}

function projectTopic({ key: [id, dmId, groupId, threadId], binding, chats, panes, root }) {
  const agent = binding.agent ?? 'claude'
  const chat = chats[dmId ?? groupId]
  const project = basename(binding.dir)
  const knownTitle = threadId ? chat?.topics?.[threadId]?.title : chat?.title
  const title = typeof knownTitle === 'string' && knownTitle.trim() ? knownTitle : project
  const candidate = panes.get(binding.tmux)
  const livePane = !binding.unloaded && !binding.closed && candidate?.command === agent ? candidate : undefined
  const url = groupId?.startsWith('-100') && threadId ? 'https://t.me/c/' + groupId.slice(4) + '/' + threadId : undefined
  return { id, title, project: basename(root), projectId: root, worktree: root === binding.dir ? undefined : project,
    agent, url, pane: livePane?.id, cwd: livePane?.cwd ?? binding.dir, bindingDir: binding.dir, sessionId: binding.sessionId }
}

async function activePanes() {
  try {
    const { stdout } = await tmux(['list-panes', '-s', '-t', AGENTS_SESSION, '-F', PANE_FORMAT])
    return parsePanes(stdout)
  } catch (error) {
    if (error.code === 1 && /no server running|no sessions|can't find session|error connecting to .*\(No such file or directory\)/.test(error.stderr)) {
      return new Map()
    }
    throw error
  }
}

function parsePanes(stdout) {
  const panes = new Map()
  for (const line of stdout.trimEnd().split('\n')) {
    const [window, id, active, dead, command, ...pathParts] = line.split(TAB)
    if (active === '1' && dead === '0' && PANE_ID.test(id)) {
      const cwd = pathParts.join(TAB)
      panes.set(window, { id, command, cwd: cwd.startsWith('/') ? cwd : undefined })
    }
  }
  return panes
}

async function readRegistry(file) {
  const registry = JSON.parse(await readFile(file, 'utf8'))
  if (!registry || typeof registry !== 'object' || Array.isArray(registry)) {
    throw new Error('Invalid Telegram registry')
  }
  return registry
}

export function tmux(args) {
  const { TMUX, ...env } = process.env
  return execute('/usr/bin/tmux', args, { env, timeout: COMMAND_LIMIT })
}
