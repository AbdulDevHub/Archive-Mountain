/**
 * Cultivation rules. Pure functions only: qi and realm are always recomputed by
 * replaying the logs day by day, so nothing derived is ever stored.
 * Rules are documented in context/ARCHITECTURE.md; change both together.
 */
import { addDays, diffDays, isoWeek, toKey, type DateKey } from './dates'

export type Weight = 'minor' | 'major'
export type Schedule = { kind: 'daily' } | { kind: 'weekly'; times: number }

export interface Habit {
  id: string
  name: string
  weight: Weight
  schedule: Schedule
  createdAt: DateKey
  archived: boolean
  /** Day it was archived; it still counted for streaks before this day. */
  archivedAt?: DateKey
}

export interface Log {
  id: string
  habitId: string
  date: DateKey
  /** Qi value of the habit at the time it was logged. */
  qi: number
}

export const QI: Record<Weight, number> = { minor: 5, major: 15 }

export interface Realm {
  index: number
  name: string
  zh: string
  /** Cumulative qi needed to enter this realm. */
  threshold: number
  blurb: string
}

export const REALMS: Realm[] = [
  { index: 0, name: 'Mortal Valley', zh: '凡人谷', threshold: 0, blurb: 'Dust, dusk and a sect bell far below the clouds.' },
  { index: 1, name: 'Qi Condensation', zh: '炼气', threshold: 300, blurb: 'Breath gathers like petals on still water.' },
  { index: 2, name: 'Foundation Establishment', zh: '筑基', threshold: 1500, blurb: 'Lanterns over the mist lake mark a path that holds.' },
  { index: 3, name: 'Golden Core', zh: '金丹', threshold: 3900, blurb: 'Stone pillars pierce a sea of clouds. Dragons pass.' },
  { index: 4, name: 'Nascent Soul', zh: '元婴', threshold: 8100, blurb: 'Islands drift free, rivers falling into the sky.' },
  { index: 5, name: 'Immortal Summit', zh: '仙', threshold: 14500, blurb: 'Gold fire under a black sun. The peak and its reflection.' },
]
export const MAX_REALM = REALMS.length - 1

export const STREAK_CAP = 14
export const STREAK_BONUS = 0.5
export const DECAY_RATE = 0.05
/** Decay starts on this many consecutive missed days. */
export const DECAY_GRACE = 2

export function streakMultiplier(streak: number): number {
  return 1 + (STREAK_BONUS * Math.min(Math.max(streak, 0), STREAK_CAP)) / STREAK_CAP
}

export function realmForQi(qi: number): number {
  let r = 0
  while (r < MAX_REALM && qi >= REALMS[r + 1].threshold) r++
  return r
}

export interface CultivationState {
  /** Total qi (floored for display). */
  qi: number
  realm: number
  /** Qi inside the current realm and how much the realm spans (Infinity at the summit). */
  realmQi: number
  realmSpan: number
  /** 0..1 progress to the next breakthrough (1 at the summit). */
  progress: number
  /** Consecutive full days, including today if today is already full. */
  streak: number
  /** Multiplier today's completions would get. */
  multiplier: number
  /** Consecutive missed days ending yesterday. */
  missedRun: number
  /** Qi earned today (after multiplier). */
  todayQi: number
  /** Qi lost to decay in total. */
  decayed: number
}

function activeDailyHabits(habits: Habit[], day: DateKey): Habit[] {
  return habits.filter(
    (h) => h.schedule.kind === 'daily' && h.createdAt <= day && (!h.archived || (h.archivedAt !== undefined && day < h.archivedAt)),
  )
}

/** Replays every day from the first log to `today` and returns the cultivation state. */
export function cultivate(habits: Habit[], logs: Log[], today: DateKey = toKey()): CultivationState {
  const byId = new Map(habits.map((h) => [h.id, h]))
  const byDate = new Map<DateKey, Log[]>()
  for (const l of logs) {
    if (l.date > today) continue
    const list = byDate.get(l.date)
    if (list) list.push(l)
    else byDate.set(l.date, [l])
  }

  let qi = 0
  let realm = 0
  let streak = 0
  let missedRun = 0
  let todayQi = 0
  let decayed = 0
  let streakBeforeToday = 0
  const weeklyCount = new Map<string, number>() // `${habitId}|${week}` -> completions

  const dates = [...byDate.keys()].sort()
  if (dates.length > 0) {
    const start = dates[0]
    const days = diffDays(start, today)
    for (let i = 0; i <= days; i++) {
      const day = addDays(start, i)
      const dayLogs = byDate.get(day) ?? []
      if (day === today) streakBeforeToday = streak
      if (dayLogs.length === 0) {
        if (day === today) break // today is not missed yet
        missedRun++
        streak = 0
        if (missedRun >= DECAY_GRACE) {
          const floor = REALMS[realm].threshold
          const loss = (qi - floor) * DECAY_RATE
          qi -= loss
          decayed += loss
        }
        continue
      }

      missedRun = 0
      const done = new Set<string>()
      let base = 0
      const week = isoWeek(day)
      for (const l of dayLogs) {
        if (done.has(l.habitId)) continue // one completion per habit per day
        done.add(l.habitId)
        const h = byId.get(l.habitId)
        if (h?.schedule.kind === 'weekly') {
          const key = `${l.habitId}|${week}`
          const n = (weeklyCount.get(key) ?? 0) + 1
          weeklyCount.set(key, n)
          if (n > h.schedule.times) continue
        }
        base += l.qi
      }

      const daily = activeDailyHabits(habits, day)
      const full = daily.length === 0 ? done.size > 0 : daily.every((h) => done.has(h.id))
      streak = full ? streak + 1 : 0
      const earned = Math.round(base * streakMultiplier(streak))
      qi += earned
      if (day === today) todayQi = earned
      realm = Math.max(realm, realmForQi(qi))
    }
  }

  const floor = REALMS[realm].threshold
  const next = realm < MAX_REALM ? REALMS[realm + 1].threshold : Infinity
  const realmSpan = next - floor
  const realmQi = Math.floor(qi - floor)
  // Today still in progress: the streak stays alive, and a full day would extend it by one.
  const todayFull = todayQi > 0 && streak > 0
  return {
    qi: Math.floor(qi),
    realm,
    realmQi,
    realmSpan,
    progress: realm === MAX_REALM ? 1 : Math.min(1, realmQi / realmSpan),
    streak: todayFull ? streak : streakBeforeToday,
    multiplier: streakMultiplier(streakBeforeToday + 1),
    missedRun,
    todayQi,
    decayed: Math.floor(decayed),
  }
}

/** Completions a weekly habit has in the ISO week of `day`. */
export function weeklyDone(habitId: string, logs: Log[], day: DateKey): number {
  const week = isoWeek(day)
  return new Set(logs.filter((l) => l.habitId === habitId && isoWeek(l.date) === week).map((l) => l.date)).size
}
