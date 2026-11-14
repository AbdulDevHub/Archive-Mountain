/** Per-key and per-pair statistics: merging, weakness ranking and the 7-day trend for the meridian map. */
import { addDays, type DateKey } from './dates'
import { physical } from './keyboard'
import type { KeyStat, StatMap } from './typing'

export function mergeStats(...maps: StatMap[]): StatMap {
  const out: StatMap = {}
  for (const m of maps) {
    for (const [id, s] of Object.entries(m)) {
      const o = (out[id] ??= { hits: 0, errors: 0, time: 0, timed: 0 })
      o.hits += s.hits
      o.errors += s.errors
      o.time += s.time
      o.timed += s.timed
    }
  }
  return out
}

/** Folds characters onto their physical key (`A` and `a` both count for `a`). */
export function byPhysicalKey(stats: StatMap): StatMap {
  const out: StatMap = {}
  for (const [ch, s] of Object.entries(stats)) {
    const o = (out[physical(ch)] ??= { hits: 0, errors: 0, time: 0, timed: 0 })
    o.hits += s.hits
    o.errors += s.errors
    o.time += s.time
    o.timed += s.timed
  }
  return out
}

/** Share of positions where the first attempt was wrong (each typed position ends in exactly one hit). */
export const errorRate = (s: KeyStat) => (s.hits === 0 ? (s.errors > 0 ? 1 : 0) : Math.min(1, s.errors / s.hits))
export const avgMs = (s: KeyStat) => (s.timed === 0 ? null : s.time / s.timed)

export interface Weakness {
  id: string
  samples: number
  errorRate: number
  avgMs: number | null
  score: number
}

/**
 * Ranks keys (or pairs) from weakest to strongest. Error rate dominates; slowness relative
 * to the median adds to it. Items with fewer than `minSamples` attempts are left out.
 */
export function weaknesses(stats: StatMap, opts: { minSamples?: number; allowed?: string; exclude?: string } = {}): Weakness[] {
  const min = opts.minSamples ?? 15
  const exclude = opts.exclude ?? ' '
  const rows = Object.entries(stats)
    .filter(([id]) => ![...id].some((c) => exclude.includes(c)) && (!opts.allowed || [...id].every((c) => opts.allowed!.includes(c))))
    .map(([id, s]) => ({ id, samples: s.hits + s.errors, errorRate: errorRate(s), avgMs: avgMs(s) }))
    .filter((r) => r.samples >= min)
  const speeds = rows.map((r) => r.avgMs).filter((v): v is number => v !== null).sort((a, b) => a - b)
  const median = speeds.length ? speeds[Math.floor(speeds.length / 2)] : null
  return rows
    // Slowness is capped so a slow-but-accurate key never outranks an error-prone one.
    .map((r) => ({ ...r, score: r.errorRate * 7 + (median && r.avgMs ? Math.min(1, Math.max(0, r.avgMs / median - 1)) * 0.6 : 0) }))
    .sort((a, b) => b.score - a.score)
}

export interface DaySample {
  date: DateKey
  keys: StatMap
}

/** Error rate on the `focus` keys for each of the 7 days ending today (null = no practice that day). */
export function trend(sessions: DaySample[], today: DateKey, focus: string[]): { date: DateKey; rate: number | null }[] {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  return days.map((date) => {
    const merged = byPhysicalKey(mergeStats(...sessions.filter((s) => s.date === date).map((s) => s.keys)))
    let hits = 0
    let errors = 0
    for (const k of focus) {
      hits += merged[k]?.hits ?? 0
      errors += merged[k]?.errors ?? 0
    }
    return { date, rate: hits === 0 ? null : Math.min(1, errors / hits) }
  })
}
