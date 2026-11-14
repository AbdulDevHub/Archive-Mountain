/**
 * Typing engine: a pure reducer over keystrokes. Stop-on-error: a wrong key is counted
 * and the cursor waits for the right one. Per-key and per-pair stats are collected as it goes.
 */

export interface KeyStat {
  /** Times the character was typed correctly. */
  hits: number
  /** Positions where the first attempt at this character was wrong. */
  errors: number
  /** Sum of inter-key times (ms) for timed hits, and how many hits were timed. */
  time: number
  timed: number
}

export type StatMap = Record<string, KeyStat>

export interface TypingState {
  text: string
  pos: number
  keystrokes: number
  errors: number
  startedAt: number | null
  lastAt: number | null
  finishedAt: number | null
  /** The current position already had a wrong press. */
  missed: boolean
  /** Positions that had at least one wrong press (for the results view). */
  mistakes: number[]
  keys: StatMap
  pairs: StatMap
}

/** Inter-key gaps longer than this are pauses, not typing speed. */
export const PAUSE_MS = 2500

export function createTyping(text: string): TypingState {
  return { text, pos: 0, keystrokes: 0, errors: 0, startedAt: null, lastAt: null, finishedAt: null, missed: false, mistakes: [], keys: {}, pairs: {} }
}

const blank = (): KeyStat => ({ hits: 0, errors: 0, time: 0, timed: 0 })

function bump(map: StatMap, id: string, f: (s: KeyStat) => void): StatMap {
  const next = { ...(map[id] ?? blank()) }
  f(next)
  return { ...map, [id]: next }
}

/** Applies one typed character at time `at` (ms). Non-character keys must be filtered out by the caller. */
export function press(state: TypingState, key: string, at: number): TypingState {
  if (state.finishedAt !== null || key.length !== 1) return state
  const expected = state.text[state.pos]
  const pair = state.pos > 0 ? state.text[state.pos - 1] + expected : null
  const startedAt = state.startedAt ?? at

  if (key !== expected) {
    if (state.missed) return { ...state, keystrokes: state.keystrokes + 1, errors: state.errors + 1, startedAt }
    const keys = bump(state.keys, expected, (s) => s.errors++)
    const pairs = pair ? bump(state.pairs, pair, (s) => s.errors++) : state.pairs
    return { ...state, keystrokes: state.keystrokes + 1, errors: state.errors + 1, startedAt, missed: true, mistakes: [...state.mistakes, state.pos], keys, pairs }
  }

  const gap = state.lastAt === null ? null : at - state.lastAt
  const timed = gap !== null && gap < PAUSE_MS && !state.missed
  const keys = bump(state.keys, expected, (s) => {
    s.hits++
    if (timed) {
      s.time += gap!
      s.timed++
    }
  })
  const pairs = pair
    ? bump(state.pairs, pair, (s) => {
        s.hits++
        if (timed) {
          s.time += gap!
          s.timed++
        }
      })
    : state.pairs
  const pos = state.pos + 1
  return {
    ...state,
    pos,
    keystrokes: state.keystrokes + 1,
    startedAt,
    lastAt: at,
    finishedAt: pos === state.text.length ? at : null,
    missed: false,
    keys,
    pairs,
  }
}

export const isDone = (s: TypingState) => s.finishedAt !== null
