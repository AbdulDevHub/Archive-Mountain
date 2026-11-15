/** Local calendar dates as `YYYY-MM-DD` strings. All day maths goes through here. */
export type DateKey = string

const pad = (n: number) => String(n).padStart(2, '0')

export function toKey(d: Date = new Date()): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function parts(key: DateKey): [number, number, number] {
  const [y, m, d] = key.split('-').map(Number)
  return [y, m, d]
}

/** Days since epoch for a key, DST-proof (uses UTC of the calendar components). */
function dayNumber(key: DateKey): number {
  const [y, m, d] = parts(key)
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000)
}

function fromDayNumber(n: number): DateKey {
  const d = new Date(n * 86_400_000)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

export function addDays(key: DateKey, n: number): DateKey {
  return fromDayNumber(dayNumber(key) + n)
}

/** b - a in whole days. */
export function diffDays(a: DateKey, b: DateKey): number {
  return dayNumber(b) - dayNumber(a)
}

/** ISO week id such as `2026-W46` (weeks start Monday). */
export function isoWeek(key: DateKey): string {
  const n = dayNumber(key)
  const weekday = (new Date(n * 86_400_000).getUTCDay() + 6) % 7 // Mon=0
  const thursday = n - weekday + 3
  const t = new Date(thursday * 86_400_000)
  const year = t.getUTCFullYear()
  const jan1 = Math.round(Date.UTC(year, 0, 1) / 86_400_000)
  const week = Math.floor((thursday - jan1) / 7) + 1
  return `${year}-W${pad(week)}`
}
