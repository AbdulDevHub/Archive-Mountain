/** US QWERTY layout: physical keys, their shifted characters and the finger that types them. */

export type Finger = 'lp' | 'lr' | 'lm' | 'li' | 'ri' | 'rm' | 'rr' | 'rp' | 'thumb'

export interface KeyDef {
  /** Unshifted character (also the key id). */
  base: string
  shift?: string
  finger: Finger
  /** Width in key units (default 1). */
  width?: number
  /** Non-character keys (shift, space) have a label instead. */
  label?: string
}

const k = (base: string, shift: string | undefined, finger: Finger): KeyDef => ({ base, shift, finger })

export const ROWS: KeyDef[][] = [
  [k('`', '~', 'lp'), k('1', '!', 'lp'), k('2', '@', 'lr'), k('3', '#', 'lm'), k('4', '$', 'li'), k('5', '%', 'li'), k('6', '^', 'ri'), k('7', '&', 'ri'), k('8', '*', 'rm'), k('9', '(', 'rr'), k('0', ')', 'rp'), k('-', '_', 'rp'), k('=', '+', 'rp')],
  [k('q', 'Q', 'lp'), k('w', 'W', 'lr'), k('e', 'E', 'lm'), k('r', 'R', 'li'), k('t', 'T', 'li'), k('y', 'Y', 'ri'), k('u', 'U', 'ri'), k('i', 'I', 'rm'), k('o', 'O', 'rr'), k('p', 'P', 'rp'), k('[', '{', 'rp'), k(']', '}', 'rp'), k('\\', '|', 'rp')],
  [k('a', 'A', 'lp'), k('s', 'S', 'lr'), k('d', 'D', 'lm'), k('f', 'F', 'li'), k('g', 'G', 'li'), k('h', 'H', 'ri'), k('j', 'J', 'ri'), k('k', 'K', 'rm'), k('l', 'L', 'rr'), k(';', ':', 'rp'), k("'", '"', 'rp')],
  [
    { base: 'LShift', label: 'Shift', finger: 'lp', width: 2.2 },
    k('z', 'Z', 'lp'), k('x', 'X', 'lr'), k('c', 'C', 'lm'), k('v', 'V', 'li'), k('b', 'B', 'li'), k('n', 'N', 'ri'), k('m', 'M', 'ri'), k(',', '<', 'rm'), k('.', '>', 'rr'), k('/', '?', 'rp'),
    { base: 'RShift', label: 'Shift', finger: 'rp', width: 2.2 },
  ],
  [{ base: ' ', label: 'Space', finger: 'thumb', width: 6.5 }],
]

const byChar = new Map<string, { key: KeyDef; shifted: boolean }>()
for (const row of ROWS) {
  for (const key of row) {
    if (key.label && key.base !== ' ') continue
    byChar.set(key.base, { key, shifted: false })
    if (key.shift) byChar.set(key.shift, { key, shifted: true })
  }
}

/** Physical key and whether Shift is needed for a character. */
export function keyFor(char: string): { key: KeyDef; shifted: boolean } | undefined {
  return byChar.get(char)
}

/** Physical key id (the unshifted character) for a typed character. */
export function physical(char: string): string {
  return byChar.get(char)?.key.base ?? char
}

const LEFT: Finger[] = ['lp', 'lr', 'lm', 'li']
/** Shift key to use: the one on the opposite hand from the character. */
export function shiftFor(char: string): 'LShift' | 'RShift' | null {
  const hit = byChar.get(char)
  if (!hit?.shifted) return null
  return LEFT.includes(hit.key.finger) ? 'RShift' : 'LShift'
}

export const TYPABLE = new Set(byChar.keys())
