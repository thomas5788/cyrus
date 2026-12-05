import { readFile } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'

const NESTED_WORKTREE = /[/][.]claude[/]worktrees[/]/
const LINKED_GIT_DIR = /[/][.]git[/]worktrees[/][^/]+$/

export async function projectRoot(directory) {
  const normalized = resolve(directory)
  const [parent, worktree] = normalized.split(NESTED_WORKTREE, 2)
  if (worktree) {
    return parent
  }
  try {
    const gitFile = await readFile(normalized + sep + '.git', 'utf8')
    if (gitFile.startsWith('gitdir: ')) {
      const gitDir = resolve(normalized, gitFile.slice('gitdir: '.length).trim())
      if (LINKED_GIT_DIR.test(gitDir)) {
        return dirname(dirname(dirname(gitDir)))
      }
    }
  } catch (error) {
    if (!['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code)) {
      throw error
    }
  }
  return normalized
}
