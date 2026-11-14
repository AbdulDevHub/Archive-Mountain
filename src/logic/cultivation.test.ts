import { describe, expect, it } from 'vitest'
import { addDays, diffDays, isoWeek } from './dates'
import { cultivate, QI, REALMS, streakMultiplier, type Habit, type Log } from './cultivation'

const START = '2026-01-05' // a Monday

function habit(id: string, weight: Habit['weight'], schedule: Habit['schedule'] = { kind: 'daily' }): Habit {
  return { id, name: id, weight, schedule, createdAt: START, archived: false }
}

let n = 0
function log(habitId: string, date: string, qi: number): Log {
  return { id: `l${n++}`, habitId, date, qi }
}

/** Logs every habit on each of `days` days starting at START, skipping `skip` offsets. */
function simulate(habits: Habit[], days: number, skip: Set<number> = new Set()): Log[] {
  const logs: Log[] = []
  for (let i = 0; i < days; i++) {
    if (skip.has(i)) continue
    for (const h of habits) logs.push(log(h.id, addDays(START, i), QI[h.weight]))
  }
  return logs
}

const routine = [habit('a', 'major'), habit('b', 'major'), habit('c', 'major'), habit('d', 'minor'), habit('e', 'minor')]

describe('dates', () => {
  it('adds days across months and DST', () => {
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(diffDays('2026-01-01', '2026-12-31')).toBe(364)
  })
  it('computes ISO weeks', () => {
    expect(isoWeek('2026-01-05')).toBe('2026-W02')
    expect(isoWeek('2026-01-01')).toBe('2026-W01')
    expect(isoWeek('2027-01-01')).toBe('2026-W53')
  })
})

describe('cultivate', () => {
  it('starts at the bottom with no logs', () => {
    const s = cultivate(routine, [], START)
    expect(s).toMatchObject({ qi: 0, realm: 0, streak: 0, progress: 0 })
  })

  it('applies the streak multiplier from day one up to the cap', () => {
    expect(streakMultiplier(0)).toBe(1)
    expect(streakMultiplier(14)).toBe(1.5)
    expect(streakMultiplier(40)).toBe(1.5)
    const s = cultivate([habit('a', 'major')], [log('a', START, 15)], START)
    expect(s.qi).toBe(Math.round(15 * streakMultiplier(1)))
    expect(s.streak).toBe(1)
  })

  it('a partial day earns base qi but breaks the streak', () => {
    const hs = [habit('a', 'major'), habit('b', 'minor')]
    const logs = [...simulate(hs, 3), log('a', addDays(START, 3), 15)]
    const s = cultivate(hs, logs, addDays(START, 4))
    expect(s.streak).toBe(0)
  })

  it('keeps the streak alive while today is still open', () => {
    const logs = simulate(routine, 5)
    const s = cultivate(routine, logs, addDays(START, 5))
    expect(s.streak).toBe(5)
    expect(s.multiplier).toBe(streakMultiplier(6))
  })

  it('caps weekly habits at their target', () => {
    const w = habit('w', 'major', { kind: 'weekly', times: 2 })
    const logs = [0, 1, 2, 3].map((i) => log('w', addDays(START, i), 15))
    const s = cultivate([w], logs, addDays(START, 3))
    // Days 3 and 4 earn nothing (over cap) but count as full days since there are no daily habits.
    const expected = Math.round(15 * streakMultiplier(1)) + Math.round(15 * streakMultiplier(2))
    expect(s.qi).toBe(expected)
  })

  it('does not decay on a single missed day but does from the second', () => {
    const one = cultivate(routine, simulate(routine, 3), addDays(START, 4)) // missed day 3
    const zero = cultivate(routine, simulate(routine, 3), addDays(START, 3))
    expect(one.qi).toBe(zero.qi)
    expect(one.missedRun).toBe(1)
    const two = cultivate(routine, simulate(routine, 3), addDays(START, 5))
    expect(two.qi).toBeLessThan(zero.qi)
    expect(two.decayed).toBeGreaterThan(0)
  })

  it('never drops a realm, even after a long gap', () => {
    const logs = simulate(routine, 30)
    const before = cultivate(routine, logs, addDays(START, 30))
    expect(before.realm).toBeGreaterThanOrEqual(1)
    const after = cultivate(routine, logs, addDays(START, 30 + 120))
    expect(after.realm).toBe(before.realm)
    expect(after.qi).toBeGreaterThanOrEqual(REALMS[before.realm].threshold)
  })

  it('a 7-day gap never lowers the realm', () => {
    const skip = new Set([40, 41, 42, 43, 44, 45, 46])
    const logs = simulate(routine, 60, skip)
    let maxRealm = 0
    for (let d = 0; d < 60; d++) {
      const s = cultivate(routine, logs, addDays(START, d))
      expect(s.realm).toBeGreaterThanOrEqual(maxRealm)
      maxRealm = s.realm
    }
  })

  it('3 major + 2 minor daily habits reach the summit in 170–200 days', () => {
    const logs = simulate(routine, 240)
    let reached = -1
    for (let d = 150; d < 240; d++) {
      if (cultivate(routine, logs, addDays(START, d)).realm === 5) {
        reached = d + 1
        break
      }
    }
    expect(reached).toBeGreaterThanOrEqual(170)
    expect(reached).toBeLessThanOrEqual(200)
  })

  it('reaches the first breakthrough within two weeks of a lighter routine', () => {
    const light = [habit('a', 'major'), habit('d', 'minor')]
    const s = cultivate(light, simulate(light, 14), addDays(START, 13))
    expect(s.realm).toBeGreaterThanOrEqual(1)
  })

  it('archiving a habit does not rewrite past streaks', () => {
    const hs = [habit('a', 'major'), habit('b', 'minor')]
    // Only 'a' was done for 5 days: not full days, so no streak.
    const logs = [0, 1, 2, 3, 4].map((i) => log('a', addDays(START, i), 15))
    const today = addDays(START, 5)
    const before = cultivate(hs, logs, today)
    const archived = hs.map((h) => (h.id === 'b' ? { ...h, archived: true, archivedAt: today } : h))
    expect(cultivate(archived, logs, today).qi).toBe(before.qi)
  })

  it('ignores logs dated in the future and duplicate completions', () => {
    const logs = [log('a', START, 15), log('a', START, 15), log('a', addDays(START, 5), 15)]
    const s = cultivate([habit('a', 'major')], logs, START)
    expect(s.qi).toBe(Math.round(15 * streakMultiplier(1)))
  })
})
