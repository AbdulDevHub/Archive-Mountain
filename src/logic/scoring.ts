/** Speed, accuracy, stars, qi and the daily-practice streak. */
import type { Lesson } from './curriculum'
import type { TypingState } from './typing'
import { addDays, type DateKey } from './dates'

/** Words per minute: (correct characters / 5) per minute, from the first keystroke to the last. */
export function wpm(s: Pick<TypingState, 'pos' | 'startedAt' | 'finishedAt' | 'lastAt'>, now?: number): number {
  if (s.startedAt === null) return 0
  const end = s.finishedAt ?? now ?? s.lastAt ?? s.startedAt
  const minutes = Math.max(1000, end - s.startedAt) / 60000
  return s.pos / 5 / minutes
}

/** Correct keystrokes / all keystrokes (1 before any typing). */
export function accuracy(s: Pick<TypingState, 'pos' | 'keystrokes'>): number {
  return s.keystrokes === 0 ? 1 : s.pos / s.keystrokes
}

export function stars(speed: number, acc: number, target: number): number {
  if (acc >= 0.98 && speed >= target * 1.25) return 5
  if (acc >= 0.96 && speed >= target) return 4
  if (acc >= 0.93 && speed >= target * 0.7) return 3
  if (acc >= 0.88) return 2
  return 1
}

export function passes(lesson: Lesson, speed: number, acc: number): boolean {
  return !!lesson.pass && speed >= lesson.pass.wpm && acc >= lesson.pass.acc
}

export const STREAK_CAP = 14
export const STREAK_BONUS = 0.5

export function streakMultiplier(streak: number): number {
  return 1 + (STREAK_BONUS * Math.min(Math.max(streak, 0), STREAK_CAP)) / STREAK_CAP
}

/**
 * Consecutive practice days ending today (or yesterday, if today has no practice yet).
 * `days` may contain duplicates and be unsorted.
 */
export function streakFor(days: DateKey[], today: DateKey): number {
  const set = new Set(days)
  let d = set.has(today) ? today : addDays(today, -1)
  let n = 0
  while (set.has(d)) {
    n++
    d = addDays(d, -1)
  }
  return n
}

/** Qi for a finished lesson: more for accuracy and stars, boosted by the streak. */
export function qiFor(chars: number, acc: number, starCount: number, multiplier: number): number {
  return Math.round((chars / 5) * acc * acc * (0.6 + 0.2 * starCount) * multiplier)
}
