import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { projectTopics, readTerminalBinding, readTopics } from './inventory.js'

const topicId = '-10055/12'
const binding = { dir: '/projects/demo', tmux: 'agent-demo', sessionId: 'active-session' }
const chats = { '-10055': { topics: { 12: { title: 'Demo topic' } } } }

for (const [label, overrides, pane, expected] of [
  ['running Claude', {}, { id: '%1', command: 'claude' }, '%1'],
  ['running Codex', { agent: 'codex' }, { id: '%1', command: 'codex' }, '%1'],
  ['unloaded', { unloaded: true }, { id: '%1', command: 'claude' }, undefined],
  ['explicitly closed', { closed: true }, { id: '%1', command: 'claude' }, undefined],
  ['shell left behind', {}, { id: '%1', command: 'zsh' }, undefined],
  ['no matching window', {}, undefined, undefined],
]) {
  test(label + ' exposes the expected terminal availability', () => {
    const [topic] = projectTopics({ bindings: { [topicId]: { ...binding, ...overrides } }, chats, panes: new Map([['agent-demo', pane]]) })
    assert.equal(topic.pane, expected)
  })
}

test('the topic retains its Telegram title and deep link even without a terminal', () => {
  const [topic] = projectTopics({ bindings: { [topicId]: binding }, chats, panes: new Map() })
  assert.deepEqual([topic.title, topic.url], ['Demo topic', 'https://t.me/c/55/12'])
})

for (const [label, pane, cwd] of [
  ['running worktree', { id: '%1', command: 'claude', cwd: '/projects/demo/feature/src' }, '/projects/demo/feature/src'],
  ['stopped worktree', undefined, '/projects/demo/feature'],
]) {
  test(label + ' shows its folder instead of the project root', () => {
    const worktree = { ...binding, dir: '/projects/demo/feature' }
    const [topic] = projectTopics({ bindings: { [topicId]: worktree }, chats, panes: new Map([[worktree.tmux, pane]]),
      roots: new Map([[worktree.dir, '/projects/demo']]) })
    assert.deepEqual([topic.cwd, topic.bindingDir, topic.projectId], [cwd, worktree.dir, '/projects/demo'])
  })
}

test('a DM binding is listed without treating native DSH as a terminal', () => {
  const topics = projectTopics({ bindings: { 'dm:42': binding, [topicId]: { ...binding, dsh: {} } },
    chats: { 42: { title: 'Direct chat' } }, panes: new Map() })
  assert.deepEqual(topics.map(({ id, title }) => [id, title]), [['dm:42', 'Direct chat']])
})

test('a deleted worktree is hidden while a stopped session with a folder remains', async () => {
  const stateDir = await mkdtemp(join(tmpdir(), 'dsh-terminal-inventory-'))
  try {
    const cwd = join(stateDir, 'project')
    const deletedWorktree = join(cwd, '.claude', 'worktrees', 'deleted')
    await mkdir(cwd)
    await writeFile(join(stateDir, 'bindings.json'), JSON.stringify({
      [topicId]: { dir: cwd, sessionId: 'saved', unloaded: true },
      '-10055/13': { dir: deletedWorktree, sessionId: 'archived', unloaded: true },
    }))
    await writeFile(join(stateDir, 'known-chats.json'), '{}')
    assert.deepEqual((await readTopics(stateDir)).map(topic => topic.id), [topicId])
    assert.equal(await readTerminalBinding(stateDir, { id: '-10055/13', sessionId: 'archived', cwd: deletedWorktree }), undefined)
  } finally {
    await rm(stateDir, { recursive: true, force: true })
  }
})
