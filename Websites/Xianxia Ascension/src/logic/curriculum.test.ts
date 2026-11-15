import { describe, expect, it } from 'vitest'
import { isUnlocked, LESSONS, lessonsInRealm, nextLesson, realmFromRecords, REALMS, type LessonRecord } from './curriculum'
import { toRecords, progressFrom, applySession, journeyFrom, type Session } from './progress'
import { passes, stars, streakFor, streakMultiplier } from './scoring'
import { LORE } from '../content/lore'

const rec = (id: string, bestStars: number, passed = false): LessonRecord => ({ id, bestStars, bestWpm: 30, bestAcc: 0.97, attempts: 1, passed })

describe('curriculum', () => {
  it('has 6 realms of 8 lessons plus a Tribulation', () => {
    expect(REALMS).toHaveLength(6)
    for (let r = 0; r < 6; r++) {
      const list = lessonsInRealm(r)
      expect(list).toHaveLength(9)
      expect(list.at(-1)!.kind).toBe('tribulation')
      expect(list.at(-1)!.pass).toEqual(REALMS[r].trib)
    }
  })

  it('only grows the allowed keys and always includes the new keys', () => {
    let prev = ''
    for (const l of LESSONS) {
      for (const c of l.newKeys) expect(l.allowed).toContain(c)
      for (const c of prev) expect(l.allowed).toContain(c)
      prev = l.allowed
    }
    expect(REALMS[5].allowed).toContain('~')
  })

  it('unlocks lessons by stars and realms by Tribulations', () => {
    const records = toRecords([rec('r0-l1', 3), rec('r0-l2', 2)])
    expect(isUnlocked(LESSONS[0], records, 0)).toBe(true)
    expect(isUnlocked(LESSONS[1], records, 0)).toBe(true)
    expect(isUnlocked(LESSONS[2], records, 0)).toBe(false)
    expect(nextLesson(0, records, 0)?.id).toBe('r0-l2')
    expect(isUnlocked(lessonsInRealm(1)[0], records, 0)).toBe(false)
    expect(realmFromRecords(toRecords([rec('r0-trib', 5, true)])).realm).toBe(1)
    // A later Tribulation without the earlier one does not count.
    expect(realmFromRecords(toRecords([rec('r1-trib', 5, true)])).realm).toBe(0)
    const all = toRecords(REALMS.map((r) => rec(`r${r.index}-trib`, 5, true)))
    expect(realmFromRecords(all)).toEqual({ realm: 5, ascended: true })
  })
})

describe('scoring', () => {
  it('awards stars at the documented thresholds', () => {
    expect(stars(10, 0.8, 20)).toBe(1)
    expect(stars(10, 0.9, 20)).toBe(2)
    expect(stars(14, 0.93, 20)).toBe(3)
    expect(stars(13.9, 0.95, 20)).toBe(2)
    expect(stars(20, 0.96, 20)).toBe(4)
    expect(stars(25, 0.98, 20)).toBe(5)
  })

  it('passes a Tribulation only with both speed and accuracy', () => {
    const trib = lessonsInRealm(0).at(-1)!
    expect(passes(trib, 15, 0.9)).toBe(true)
    expect(passes(trib, 14.9, 0.99)).toBe(false)
    expect(passes(trib, 30, 0.89)).toBe(false)
    expect(passes(LESSONS[0], 99, 1)).toBe(false)
  })

  it('counts a streak that is still alive if today has no practice yet', () => {
    expect(streakFor(['2026-03-01', '2026-03-02', '2026-03-03'], '2026-03-03')).toBe(3)
    expect(streakFor(['2026-03-01', '2026-03-02'], '2026-03-03')).toBe(2)
    expect(streakFor(['2026-03-01'], '2026-03-03')).toBe(0)
    expect(streakMultiplier(14)).toBe(1.5)
  })
})

describe('progress', () => {
  const session = (lessonId: string, date: string, qi: number): Session => ({ id: lessonId + date, lessonId, realm: 0, date, wpm: 20, acc: 0.95, chars: 160, durationMs: 60000, stars: 3, qi, passed: false, keys: {}, pairs: {} })

  it('sums qi, tracks today and reports Tribulation readiness', () => {
    const records = toRecords(lessonsInRealm(0).filter((l) => l.kind !== 'tribulation').map((l) => rec(l.id, 3)))
    const p = progressFrom(records, [session('r0-l1', '2026-03-01', 10), session('r0-l2', '2026-03-02', 5)], '2026-03-02')
    expect(p.qi).toBe(15)
    expect(p.todayQi).toBe(5)
    expect(p.streak).toBe(2)
    expect(p.mastered(0)).toEqual({ done: 8, total: 8 })
    expect(p.trib(0)).toBe('ready')
    expect(p.trib(1)).toBe('locked')
  })

  it('keeps the best result per lesson and never un-passes', () => {
    const l = lessonsInRealm(0).at(-1)!
    let r = applySession(undefined, l, { wpm: 16, acc: 0.95, stars: 3, passed: true })
    r = applySession(r, l, { wpm: 12, acc: 0.9, stars: 2, passed: false })
    expect(r).toMatchObject({ bestStars: 3, bestWpm: 16, attempts: 2, passed: true })
  })

  it('sums the journey for the ascension card', () => {
    const records = toRecords([rec('r0-l1', 5), rec('r0-l2', 4), rec('r5-trib', 5, true)])
    const final = (wpm: number, passed: boolean): Session => ({ ...session('r5-trib', '2026-04-10', 50), wpm, acc: 0.97, passed })
    const j = journeyFrom(records, [session('r0-l1', '2026-03-01', 10), session('r0-l1', '2026-03-01', 10), final(44, true), final(52, false), final(41, true), { ...session('meditation', '2026-04-11', 5), wpm: 90 }])
    expect(j.sessions).toBe(6)
    expect(j.chars).toBe(960)
    expect(j.minutes).toBe(6)
    expect(j.days).toBe(3)
    expect(j.firstDate).toBe('2026-03-01')
    expect(j.perfect).toEqual({ done: 1, total: 48 })
    // Meditation speeds don't count; the final Tribulation reports its best passed attempt.
    expect(j.bestWpm).toBe(52)
    expect(j.final).toEqual({ wpm: 44, acc: 0.97 })
    expect(journeyFrom(toRecords([]), []).final).toBeNull()
  })
})

describe('lore', () => {
  it('only uses characters the realm has taught, with straight quotes', () => {
    for (const p of LORE) {
      const allowed = REALMS[p.realm].allowed
      const bad = [...p.text].filter((c) => !allowed.includes(c))
      expect(bad, p.text).toEqual([])
    }
    expect(LORE.length).toBeGreaterThanOrEqual(60)
  })
})
