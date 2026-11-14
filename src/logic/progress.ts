/** Overall progress derived from lesson records and sessions (nothing derived is stored). */
import { lessonsInRealm, realmFromRecords, tribulationOf, UNLOCK_STARS, type Lesson, type LessonRecord, type Records } from './curriculum'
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
