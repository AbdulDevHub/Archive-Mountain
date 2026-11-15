/**
 * Lesson text generators. Every generator only emits characters from `lesson.allowed`
 * (enforced by tests), so a lesson never asks for a key that has not been taught.
 */
import { WORDS } from '../content/words'
import { LORE } from '../content/lore'
import type { Lesson } from './curriculum'
import { pick, seeded, weighted, type Rand } from './random'

const fits = (w: string, allowed: string) => [...w].every((c) => allowed.includes(c))
const isLower = (c: string) => c >= 'a' && c <= 'z'
const isUpper = (c: string) => c >= 'A' && c <= 'Z'
const isDigit = (c: string) => c >= '0' && c <= '9'

const PAIRS: Record<string, string> = { '(': ')', '[': ']', '{': '}', '<': '>', '"': '"' }
const TRAILING = ',.;:?!'

/** Joins tokens with spaces until `length` is reached. */
function fill(length: number, next: () => string): string {
  const parts: string[] = []
  let n = 0
  while (n < length) {
    const t = next()
    if (!t) continue
    parts.push(t)
    n += t.length + 1
  }
  return parts.join(' ')
}

function wordPool(allowed: string): string[] {
  return WORDS.filter((w) => fits(w, allowed))
}

function capitalize(w: string) {
  return w[0].toUpperCase() + w.slice(1)
}

/** A short random letter cluster mixing new and known keys. */
function cluster(r: Rand, fresh: string[], known: string[], len: number, freshBias: number): string {
  let s = ''
  for (let i = 0; i < len; i++) s += known.length && r() > freshBias ? pick(r, known) : pick(r, fresh)
  return s
}

/** Wraps or decorates `word` with a punctuation or symbol key, using only allowed characters. */
function decorate(r: Rand, key: string, word: string, allowed: string): string {
  const close = PAIRS[key]
  if (close && allowed.includes(close)) return key + word + close
  const open = Object.keys(PAIRS).find((o) => PAIRS[o] === key)
  if (open && allowed.includes(open)) return open + word + key
  if (TRAILING.includes(key)) return word + key
  if (key === "'") return r() < 0.5 && fits("'s", allowed) ? word + "'s" : `'${word}'`
  if (key === '-' || key === '_' || key === '+' || key === '=' || key === '|' || key === '\\' || key === '/' || key === '&' || key === '*') {
    const pool = wordPool(allowed.replace(/[A-Z]/g, ''))
    return word + key + (pool.length ? pick(r, pool).slice(0, 5) : word)
  }
  if (key === '%' && allowed.includes('1')) return String(1 + Math.floor(r() * 99)) + '%'
  if (key === '$' && allowed.includes('1')) return '$' + String(1 + Math.floor(r() * 999))
  return key + word
}

function numberToken(r: Rand, digits: string[]): string {
  const len = 1 + Math.floor(r() * 4)
  let s = ''
  for (let i = 0; i < len; i++) s += pick(r, digits)
  return s
}

/** Drill: patterns of the new keys first, then the new keys mixed with known ones and real words. */
export function drillText(lesson: Lesson, r: Rand): string {
  const fresh = [...lesson.newKeys]
  const known = [...lesson.allowed].filter((c) => c !== ' ' && !fresh.includes(c))
  const knownLower = known.filter(isLower)
  const pool = wordPool(lesson.allowed.replace(/[^a-z]/g, '') || ' ')
  const freshLower = fresh.filter(isLower)
  const freshWords = pool.filter((w) => freshLower.some((c) => w.includes(c)))
  let made = 0

  // One full shuffled pass over the new keys first, so every new key appears at least once.
  const order = [...fresh].sort(() => r() - 0.5)
  return fill(lesson.length, () => {
    made++
    const key = made <= order.length ? order[made - 1] : pick(r, fresh)
    // Letters: repeated patterns, then clusters and real words.
    if (isLower(key)) {
      if (made <= 6) return cluster(r, freshLower, [], 2 + Math.floor(r() * 3), 1)
      if (freshWords.length >= 4 && r() < 0.45) return pick(r, freshWords)
      return cluster(r, freshLower, knownLower, 3 + Math.floor(r() * 3), knownLower.length ? 0.55 : 1)
    }
    if (isUpper(key)) {
      const starts = pool.filter((w) => w[0] === key.toLowerCase())
      return starts.length ? capitalize(pick(r, starts)) : key + cluster(r, knownLower.length ? knownLower : ['a'], [], 2, 1)
    }
    if (isDigit(key)) {
      const digits = fresh.filter(isDigit)
      return made <= 4 ? key.repeat(2 + Math.floor(r() * 2)) : numberToken(r, r() < 0.6 ? digits : [...digits, ...known.filter(isDigit)])
    }
    const base = pool.length ? pick(r, pool) : cluster(r, knownLower.length ? knownLower : ['a'], [], 3, 1)
    return decorate(r, key, base, lesson.allowed)
  })
}

/** Words: real words from the allowed letters, shaped into sentences once punctuation is taught. */
export function wordsText(lesson: Lesson, r: Rand, weights?: (w: string) => number): string {
  const allowed = lesson.allowed
  const pool = wordPool(allowed)
  const w = weights ? pool.map(weights) : null
  const nextWord = () => (w ? pool[weighted(r, w)] : pick(r, pool))
  const caps = allowed.includes('A')
  const stops = ['.', '?', '!'].filter((c) => allowed.includes(c))
  const comma = allowed.includes(',')
  const digits = [...allowed].filter(isDigit)
  const symbols = [...allowed].filter((c) => !isLower(c) && !isUpper(c) && !isDigit(c) && c !== ' ' && !'.,?!'.includes(c))
  const symbolic = allowed.includes('@')

  let sentence = 0
  let start = true
  return fill(lesson.length, () => {
    let t: string
    if (digits.length && r() < 0.12) t = numberToken(r, digits)
    else if (symbolic && r() < 0.15) t = decorate(r, pick(r, symbols), nextWord(), allowed)
    else t = nextWord()
    if (start && caps && isLower(t[0])) t = capitalize(t)
    start = false
    sentence++
    if (stops.length && sentence >= 4 && r() < 0.25) {
      t += caps ? pick(r, stops) : stops[0]
      sentence = 0
      start = true
    } else if (comma && sentence >= 3 && r() < 0.12) t += ','
    else if (!stops.length && allowed.includes(';') && r() < 0.08) t += ';'
    return t
  })
}

/** Lore: an original passage for this realm (two joined if the lesson is long). */
export function loreText(lesson: Lesson, r: Rand): string {
  const passages = LORE.filter((p) => p.realm === lesson.realm && fits(p.text, lesson.allowed))
  if (!passages.length) return wordsText(lesson, r)
  let text = pick(r, passages).text
  for (let tries = 0; text.length < lesson.length * 0.8 && tries < 8; tries++) {
    const more = pick(r, passages).text
    if (!text.includes(more)) text += ' ' + more
  }
  return text
}

/** Meditation: words rich in the weakest keys and pairs, interleaved with short key drills. */
export function meditationText(lesson: Lesson, r: Rand, weakKeys: string[], weakPairs: string[]): string {
  if (!weakKeys.length && !weakPairs.length) return wordsText(lesson, r)
  const keys = weakKeys.filter((k) => lesson.allowed.includes(k))
  const pairs = weakPairs.filter((p) => fits(p, lesson.allowed))
  const weight = (w: string) => {
    let n = 1
    for (const k of keys) for (const c of w) if (c === k || c.toLowerCase() === k) n += 3
    for (const p of pairs) if (w.includes(p)) n += 5
    return n
  }
  const words = wordsText({ ...lesson, length: lesson.length }, r, weight).split(' ')
  // Every few words, a short focused drill on one weak key or pair.
  const out: string[] = []
  words.forEach((word, i) => {
    out.push(word)
    if (i % 5 === 4) {
      const focus = pairs.length && r() < 0.5 ? pick(r, pairs) : keys.length ? pick(r, keys).repeat(2) : ''
      if (focus.trim() && !focus.includes(' ')) out.push(focus, focus)
    }
  })
  return out.join(' ').replace(/\s+/g, ' ').trim()
}

/** Text for any lesson. `seed` makes it reproducible; pass weak keys/pairs for Meditation. */
export function lessonText(lesson: Lesson, seed: number, weak?: { keys: string[]; pairs: string[] }): string {
  const r = seeded(seed)
  switch (lesson.kind) {
    case 'drill':
      return drillText(lesson, r)
    case 'words':
      return wordsText(lesson, r)
    case 'lore':
      return loreText(lesson, r)
    case 'tribulation':
      return lesson.realm >= 3 ? loreText(lesson, r) : wordsText(lesson, r)
    case 'meditation':
      return meditationText(lesson, r, weak?.keys ?? [], weak?.pairs ?? [])
  }
}
