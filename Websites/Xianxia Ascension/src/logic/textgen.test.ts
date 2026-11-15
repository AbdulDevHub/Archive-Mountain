import { describe, expect, it } from 'vitest'
import { LESSONS, meditationLesson } from './curriculum'
import { lessonText } from './textgen'
import { weaknesses, trend } from './stats'
import { WORDS } from '../content/words'
import type { StatMap } from './typing'

describe('lesson text', () => {
  it('never uses a key the lesson has not taught (every lesson, many seeds)', () => {
    for (const lesson of LESSONS) {
      for (let seed = 1; seed <= 25; seed++) {
        const text = lessonText(lesson, seed)
        const bad = [...new Set(text)].filter((c) => !lesson.allowed.includes(c))
        expect(bad, `${lesson.id} seed ${seed}: ${text}`).toEqual([])
        expect(text).toBe(text.trim())
        expect(text).not.toMatch(/ {2}/)
        expect(text.length).toBeGreaterThanOrEqual(Math.min(100, lesson.length * 0.5))
      }
    }
  })

  it('is reproducible for a seed', () => {
    expect(lessonText(LESSONS[5], 42)).toBe(lessonText(LESSONS[5], 42))
    expect(lessonText(LESSONS[5], 42)).not.toBe(lessonText(LESSONS[5], 43))
  })

  it('every drill shows every one of its new keys', () => {
    for (const lesson of LESSONS.filter((l) => l.kind === 'drill')) {
      for (let seed = 1; seed <= 60; seed++) {
        const text = lessonText(lesson, seed)
        const missing = [...lesson.newKeys].filter((k) => !text.includes(k))
        expect(missing, `${lesson.id} seed ${seed}`).toEqual([])
      }
    }
  }, 20_000) // heavy by design: 60 seeds per drill

  it('drills lean on the new keys', () => {
    const lesson = LESSONS.find((l) => l.id === 'r1-l1')! // E and I
    const text = lessonText(lesson, 7).replace(/ /g, '')
    const fresh = [...text].filter((c) => 'ei'.includes(c)).length
    expect(fresh / text.length).toBeGreaterThan(0.3)
  })

  it('has enough home-row words for the first realm', () => {
    expect(WORDS.filter((w) => /^[asdfghjkl]+$/.test(w)).length).toBeGreaterThanOrEqual(40)
  })

  it('meditation text is rich in the weak keys', () => {
    const lesson = meditationLesson(2)
    const base = lessonText({ ...lesson, kind: 'words' }, 3)
    const med = lessonText(lesson, 3, { keys: ['v', 'b'], pairs: ['br'] })
    const share = (t: string) => [...t].filter((c) => c === 'v' || c === 'b').length / t.length
    expect(share(med)).toBeGreaterThan(share(base) * 2)
  })
})

describe('stats', () => {
  const s = (hits: number, errors: number, avg = 200) => ({ hits, errors, time: avg * hits, timed: hits })

  it('ranks keys by error rate first, needing enough samples', () => {
    const stats: StatMap = { a: s(100, 2), b: s(40, 10), c: s(5, 4), d: s(100, 2, 600), ' ': s(300, 30) }
    const ranked = weaknesses(stats).map((w) => w.id)
    expect(ranked[0]).toBe('b')
    expect(ranked).not.toContain('c') // too few samples
    expect(ranked).not.toContain(' ')
    expect(ranked.indexOf('d')).toBeLessThan(ranked.indexOf('a')) // slower at equal errors
  })

  it('builds a 7-day trend for the focus keys', () => {
    const t = trend([{ date: '2026-03-07', keys: { A: s(8, 2), b: s(10, 0) } }], '2026-03-07', ['a'])
    expect(t).toHaveLength(7)
    expect(t[6].rate).toBeCloseTo(0.25)
    expect(t[0].rate).toBeNull()
  })
})
