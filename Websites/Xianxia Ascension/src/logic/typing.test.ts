import { describe, expect, it } from 'vitest'
import { createTyping, press, PAUSE_MS, type TypingState } from './typing'
import { accuracy, wpm } from './scoring'

function typeAll(s: TypingState, keys: string, start = 0, gap = 200): TypingState {
  let t = start
  for (const k of keys) {
    s = press(s, k, t)
    t += gap
  }
  return s
}

describe('typing engine', () => {
  it('advances on correct keys and finishes at the end', () => {
    const s = typeAll(createTyping('fj fj'), 'fj fj')
    expect(s.pos).toBe(5)
    expect(s.finishedAt).toBe(800)
    expect(s.errors).toBe(0)
    expect(accuracy(s)).toBe(1)
  })

  it('waits on a wrong key and counts the error once per position in the stats', () => {
    let s = createTyping('ab')
    s = press(s, 'x', 0)
    s = press(s, 'y', 100)
    expect(s.pos).toBe(0)
    expect(s.keystrokes).toBe(2)
    expect(s.errors).toBe(2)
    expect(s.keys.a.errors).toBe(1)
    s = press(s, 'a', 200)
    expect(s.pos).toBe(1)
    expect(s.mistakes).toEqual([0])
    expect(accuracy(s)).toBeCloseTo(1 / 3)
  })

  it('records pair stats and inter-key timing, skipping pauses and recovered keys', () => {
    let s = createTyping('abc')
    s = press(s, 'a', 0)
    s = press(s, 'b', 300)
    s = press(s, 'c', 300 + PAUSE_MS + 1)
    expect(s.keys.b).toMatchObject({ hits: 1, timed: 1, time: 300 })
    expect(s.keys.c.timed).toBe(0)
    expect(s.pairs.ab.hits).toBe(1)
  })

  it('ignores input after finishing and non-character keys', () => {
    let s = typeAll(createTyping('a'), 'a')
    s = press(s, 'b', 999)
    expect(s.keystrokes).toBe(1)
    expect(press(createTyping('a'), 'Shift', 0).keystrokes).toBe(0)
  })

  it('computes WPM from correct characters over elapsed time', () => {
    // 50 chars in 60 s = 10 words per minute
    const s = { pos: 50, startedAt: 0, finishedAt: 60_000, lastAt: 60_000 }
    expect(wpm(s)).toBeCloseTo(10)
  })
})
