import assert from 'node:assert/strict'
import test from 'node:test'
import { terminalKey, terminalScreen, tmuxKey } from './terminal-input.js'

const esc = String.fromCharCode(27)

test('keyboard sequences map to named tmux keys, not raw commands', () => {
  assert.deepEqual([terminalKey(String.fromCharCode(13)), terminalKey(esc + '[A'), terminalKey(esc + '[123~')], ['Enter', 'Up', undefined])
})

test('keyboard Backspace and the toolbar button use the same tmux erase key', () => {
  assert.deepEqual([terminalKey(String.fromCharCode(127)), tmuxKey('Backspace')], ['BSpace', 'BSpace'])
})

test('screen keeps formatting but strips other control introducers', () => {
  const content = esc + '[32mgreen' + esc + '[0m' + esc + ']0;title' + String.fromCharCode(7)
  assert.equal(terminalScreen(content), esc + '[32mgreen' + esc + '[0m')
})
