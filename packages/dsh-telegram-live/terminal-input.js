export const MAX_INPUT = 4096
const ESC = String.fromCharCode(27)
const KEYS = new Map([
  ['\r', 'Enter'], [ESC, 'Escape'], [String.fromCharCode(3), 'C-c'], ['\t', 'Tab'],
  [String.fromCharCode(127), 'Backspace'], [ESC+'[A', 'Up'], [ESC+'[B', 'Down'],
  [ESC+'[C', 'Right'], [ESC+'[D', 'Left'], [ESC+'[H', 'Home'], [ESC+'[F', 'End'],
  [ESC+'[3~', 'Delete'], [ESC+'[Z', 'BTab'],
])

export function terminalKey(input) {
  return tmuxKey(KEYS.get(input))
}

export function tmuxKey(key) {
  // tmux воспринимает неизвестное имя Backspace как буквальный текст.
  return key === 'Backspace' ? 'BSpace' : key
}

export function terminalScreen(screen) {
  // Разрешены только цвета и стили; команды из вывода агента не воспроизводятся.
  const withoutStrings = screen.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '')
  return withoutStrings.replace(/\x1b\[[0-9;:]*m|[\x00-\x09\x0b-\x1f\x7f-\x9f]/g, sequence => sequence.length > 1 ? sequence : '')
}
