import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { projectRoot } from './projects.js'

test('nested worktree stays grouped after its directory disappears', async () => {
  assert.equal(await projectRoot('/repos/console/.claude/worktrees/fixes'), '/repos/console')
})

test('similarly named directories are not mistaken for Claude worktrees', async () => {
  const directory = '/repos/console/xclaude/worktrees/fixes'
  assert.equal(await projectRoot(directory), directory)
})

test('a linked checkout shares the main project group', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'dsh-tg-project-'))
  try {
    const checkout = join(parent, 'console-feature')
    await mkdir(checkout)
    await writeFile(join(checkout, '.git'), 'gitdir: ../console/.git/worktrees/console-feature')
    assert.equal(await projectRoot(checkout), join(parent, 'console'))
  } finally {
    await rm(parent, { recursive: true, force: true })
  }
})
