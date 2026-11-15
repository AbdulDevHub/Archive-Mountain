/** Overall progress derived from lesson records and sessions (nothing derived is stored). */
import { lessonsInRealm, MAX_REALM, realmFromRecords, REALMS, tribulationOf, UNLOCK_STARS, type Lesson, type LessonRecord, type Records } from './curriculum'
import type { DateKey } from './dates'
import { streakFor, streakMultiplier } from './scoring'
import type { StatMap } from './typing'

export interface Session {
  id: string
  lessonId: string
  realm: number
  date: DateKey
  wpm: number
  acc: number
  chars: number
  durationMs: number
  stars: number
  qi: number
  passed: boolean
  keys: StatMap
  pairs: StatMap
}

export type TribState = 'locked' | 'ready' | 'passed'

export interface Progress {
  realm: number
  ascended: boolean
  qi: number
  todayQi: number
  streak: number
  /** Multiplier the next session today would get. */
  multiplier: number
  bestWpm: number
  /** Lessons at UNLOCK_STARS+ in the given realm (excluding the Tribulation). */
  mastered: (realm: number) => { done: number; total: number }
  trib: (realm: number) => TribState
}

export function toRecords(list: LessonRecord[]): Records {
  return new Map(list.map((r) => [r.id, r]))
}

export function progressFrom(records: Records, sessions: Session[], today: DateKey): Progress {
  const { realm, ascended } = realmFromRecords(records)
  const days = sessions.map((s) => s.date)
  const streak = streakFor(days, today)
  const practisedToday = days.includes(today)
  const mastered = (r: number) => {
    const list = lessonsInRealm(r).filter((l) => l.kind !== 'tribulation')
    return { done: list.filter((l) => (records.get(l.id)?.bestStars ?? 0) >= UNLOCK_STARS).length, total: list.length }
  }
  const trib = (r: number): TribState => {
    if (records.get(tribulationOf(r).id)?.passed) return 'passed'
    const m = mastered(r)
    return r <= realm && m.done === m.total ? 'ready' : 'locked'
  }
  return {
    realm,
    ascended,
    qi: sessions.reduce((a, s) => a + s.qi, 0),
    todayQi: sessions.filter((s) => s.date === today).reduce((a, s) => a + s.qi, 0),
    streak,
    multiplier: streakMultiplier(practisedToday ? streak : streak + 1),
    bestWpm: Math.round(Math.max(0, ...sessions.filter((s) => s.lessonId !== 'meditation').map((s) => s.wpm))),
    mastered,
    trib,
  }
}

/** Updates a lesson's best record with a finished session. */
export function applySession(prev: LessonRecord | undefined, lesson: Lesson, s: Pick<Session, 'wpm' | 'acc' | 'stars' | 'passed'>): LessonRecord {
  return {
    id: lesson.id,
    bestStars: Math.max(prev?.bestStars ?? 0, s.stars),
    bestWpm: Math.max(prev?.bestWpm ?? 0, s.wpm),
    bestAcc: Math.max(prev?.bestAcc ?? 0, s.acc),
    attempts: (prev?.attempts ?? 0) + 1,
    passed: (prev?.passed ?? false) || s.passed,
  }
}

export interface Journey {
  /** Lessons, Tribulations and Meditations finished. */
  sessions: number
  /** Correct characters typed in all of them. */
  chars: number
  minutes: number
  /** Distinct days with practice. */
  days: number
  firstDate: DateKey | null
  /** Lessons (not Tribulations) at 5 stars, out of all lessons. */
  perfect: { done: number; total: number }
  bestWpm: number
  /** The final Tribulation's best attempt, once passed. */
  final: { wpm: number; acc: number } | null
}

/** Totals for the ascension ending card. */
export function journeyFrom(records: Records, sessions: Session[]): Journey {
  const lessons = REALMS.flatMap((r) => lessonsInRealm(r.index)).filter((l) => l.kind !== 'tribulation')
  const finalId = tribulationOf(MAX_REALM).id
  const finals = sessions.filter((s) => s.lessonId === finalId && s.passed)
  const best = finals.reduce<Session | null>((a, s) => (!a || s.wpm > a.wpm ? s : a), null)
  const dates = [...new Set(sessions.map((s) => s.date))].sort()
  return {
    sessions: sessions.length,
    chars: sessions.reduce((a, s) => a + s.chars, 0),
    minutes: Math.round(sessions.reduce((a, s) => a + s.durationMs, 0) / 60000),
    days: dates.length,
    firstDate: dates[0] ?? null,
    perfect: { done: lessons.filter((l) => (records.get(l.id)?.bestStars ?? 0) >= 5).length, total: lessons.length },
    bestWpm: Math.round(Math.max(0, ...sessions.filter((s) => s.lessonId !== 'meditation').map((s) => s.wpm))),
    final: best ? { wpm: best.wpm, acc: best.acc } : null,
  }
}
