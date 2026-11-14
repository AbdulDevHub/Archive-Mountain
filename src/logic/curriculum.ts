/**
 * The course: 6 realms, each a key group with ~8 lessons and a Tribulation test.
 * Rules are documented in context/ARCHITECTURE.md; change both together.
 */

export type LessonKind = 'drill' | 'words' | 'lore' | 'tribulation' | 'meditation'

export interface Lesson {
  id: string
  realm: number
  /** Position inside the realm (the Tribulation is last). */
  index: number
  title: string
  kind: LessonKind
  /** Keys this lesson introduces (drills weight them heavily). */
  newKeys: string
  /** Every character the lesson text may contain (space included). */
  allowed: string
  /** WPM the lesson is tuned for (stars scale from it). */
  target: number
  /** Approximate text length in characters. */
  length: number
  /** Tribulation pass bar. */
  pass?: { wpm: number; acc: number }
}

export interface RealmDef {
  index: number
  name: string
  zh: string
  blurb: string
  keys: string
  /** Characters unlocked by the end of this realm. */
  allowed: string
  trib: { wpm: number; acc: number }
}

const R0 = 'asdfghjkl; '
const R1 = R0 + 'qwertyuiop'
const R2 = R1 + 'zxcvbnm,./'
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const R3 = R2 + UPPER + `'"?!-:`
const R4 = R3 + '1234567890'
const R5 = R4 + '@#$%^&*()_+=[]{}<>|\\~`'

export const REALMS: RealmDef[] = [
  { index: 0, name: 'Mortal Valley', zh: '凡人谷', blurb: 'Every path begins at the home row, where the fingers rest.', keys: 'Home row', allowed: R0, trib: { wpm: 15, acc: 0.9 } },
  { index: 1, name: 'Qi Condensation', zh: '炼气', blurb: 'Breath gathers like petals on still water. The top row awakens.', keys: 'Top row', allowed: R1, trib: { wpm: 20, acc: 0.92 } },
  { index: 2, name: 'Foundation Establishment', zh: '筑基', blurb: 'Lanterns over the mist lake mark a path that holds.', keys: 'Bottom row', allowed: R2, trib: { wpm: 24, acc: 0.93 } },
  { index: 3, name: 'Golden Core', zh: '金丹', blurb: 'Stone pillars pierce a sea of clouds. Words take on capitals and voice.', keys: 'Capitals and punctuation', allowed: R3, trib: { wpm: 27, acc: 0.94 } },
  { index: 4, name: 'Nascent Soul', zh: '元婴', blurb: 'Islands drift free, and the number row counts the years.', keys: 'Number row', allowed: R4, trib: { wpm: 30, acc: 0.94 } },
  { index: 5, name: 'Immortal Summit', zh: '仙', blurb: 'Gold fire under a black sun. Every key answers you.', keys: 'Symbols and mastery', allowed: R5, trib: { wpm: 40, acc: 0.96 } },
]
export const MAX_REALM = REALMS.length - 1

interface Spec {
  title: string
  kind: Exclude<LessonKind, 'tribulation' | 'meditation'>
  keys?: string
  length?: number
}

const SPECS: Spec[][] = [
  [
    { title: 'F and J', kind: 'drill', keys: 'fj' },
    { title: 'D and K', kind: 'drill', keys: 'dk' },
    { title: 'S and L', kind: 'drill', keys: 'sl' },
    { title: 'A and ;', kind: 'drill', keys: 'a;' },
    { title: 'G and H', kind: 'drill', keys: 'gh' },
    { title: 'First words', kind: 'words' },
    { title: 'Home row flow', kind: 'words' },
    { title: 'Steady hands', kind: 'words', length: 200 },
  ],
  [
    { title: 'E and I', kind: 'drill', keys: 'ei' },
    { title: 'R and U', kind: 'drill', keys: 'ru' },
    { title: 'T and Y', kind: 'drill', keys: 'ty' },
    { title: 'W and O', kind: 'drill', keys: 'wo' },
    { title: 'Q and P', kind: 'drill', keys: 'qp' },
    { title: 'Rising words', kind: 'words' },
    { title: 'Two rows as one', kind: 'words' },
    { title: 'Gathering qi', kind: 'words', length: 220 },
  ],
  [
    { title: 'V and M', kind: 'drill', keys: 'vm' },
    { title: 'B and N', kind: 'drill', keys: 'bn' },
    { title: 'C and comma', kind: 'drill', keys: 'c,' },
    { title: 'X and period', kind: 'drill', keys: 'x.' },
    { title: 'Z and slash', kind: 'drill', keys: 'z/' },
    { title: 'All letters', kind: 'words' },
    { title: 'Pauses and stops', kind: 'words' },
    { title: 'Lake of words', kind: 'words', length: 240 },
  ],
  [
    { title: 'Capitals, left shift', kind: 'drill', keys: 'HJKLYUIOPNM' },
    { title: 'Capitals, right shift', kind: 'drill', keys: 'ASDFGQWERTZXCVB' },
    { title: 'Quotes and dashes', kind: 'drill', keys: `'"-` },
    { title: 'Questions and cries', kind: 'drill', keys: '?!:' },
    { title: 'The sect rules', kind: 'lore' },
    { title: 'An elder speaks', kind: 'lore' },
    { title: 'Manual of breath', kind: 'lore' },
    { title: 'Voices on the pillars', kind: 'lore' },
  ],
  [
    { title: '1 2 3', kind: 'drill', keys: '123' },
    { title: '4 5', kind: 'drill', keys: '45' },
    { title: '6 7', kind: 'drill', keys: '67' },
    { title: '8 9 0', kind: 'drill', keys: '890' },
    { title: 'Counting years', kind: 'words' },
    { title: 'Records of the isles', kind: 'lore' },
    { title: 'The thousand steps', kind: 'lore' },
    { title: 'Ledger of souls', kind: 'lore' },
  ],
  [
    { title: '! @ #', kind: 'drill', keys: '@#$' },
    { title: '% ^ &', kind: 'drill', keys: '%^&*' },
    { title: 'Brackets', kind: 'drill', keys: '()[]{}' },
    { title: 'Signs and marks', kind: 'drill', keys: '_+=<>|\\~`' },
    { title: 'Talisman script', kind: 'words' },
    { title: 'The black sun', kind: 'lore' },
    { title: 'Mirror lake', kind: 'lore' },
    { title: 'The last door', kind: 'lore' },
  ],
]

function buildLessons(): Lesson[] {
  const out: Lesson[] = []
  for (let r = 0; r < SPECS.length; r++) {
    const realm = REALMS[r]
    const prevAllowed = r === 0 ? ' ' : REALMS[r - 1].allowed
    // Unlock this realm's keys in lesson order, so each lesson only uses what has been taught.
    let known = prevAllowed
    const realmTarget = realm.trib.wpm
    SPECS[r].forEach((spec, i) => {
      if (spec.keys) known += [...spec.keys].filter((c) => !known.includes(c)).join('')
      // Drills come first in every realm, so words/lore lessons may use the whole realm's set.
      const allowed = spec.kind === 'drill' ? known : realm.allowed
      out.push({
        id: `r${r}-l${i + 1}`,
        realm: r,
        index: i,
        title: spec.title,
        kind: spec.kind,
        newKeys: spec.keys ?? '',
        allowed,
        target: Math.round(realmTarget * (0.6 + 0.4 * (i / SPECS[r].length))),
        length: spec.length ?? (spec.kind === 'lore' ? 260 : 160),
      })
    })
    out.push({
      id: `r${r}-trib`,
      realm: r,
      index: SPECS[r].length,
      title: 'Tribulation',
      kind: 'tribulation',
      newKeys: '',
      allowed: realm.allowed,
      target: realm.trib.wpm,
      length: r >= 3 ? 300 : 240,
      pass: realm.trib,
    })
  }
  return out
}

export const LESSONS: Lesson[] = buildLessons()
export const lessonById = new Map(LESSONS.map((l) => [l.id, l]))
export const lessonsInRealm = (realm: number) => LESSONS.filter((l) => l.realm === realm)
export const tribulationOf = (realm: number) => LESSONS.find((l) => l.realm === realm && l.kind === 'tribulation')!

/** Meditation drills: adaptive practice at the current realm's keys. */
export function meditationLesson(realm: number): Lesson {
  const r = REALMS[realm]
  return { id: 'meditation', realm, index: -1, title: 'Meditation', kind: 'meditation', newKeys: '', allowed: r.allowed, target: Math.round(r.trib.wpm * 0.85), length: 200 }
}

/** Stars needed on a lesson to unlock the next one. */
export const UNLOCK_STARS = 3

export interface LessonRecord {
  id: string
  bestStars: number
  bestWpm: number
  bestAcc: number
  attempts: number
  passed: boolean
}

export type Records = Map<string, LessonRecord>

/** Highest realm reached: one per consecutive passed Tribulation, capped at the summit. */
export function realmFromRecords(records: Records): { realm: number; ascended: boolean } {
  let passed = 0
  while (passed < REALMS.length && records.get(`r${passed}-trib`)?.passed) passed++
  return { realm: Math.min(MAX_REALM, passed), ascended: passed === REALMS.length }
}

/** A lesson is open when its realm is reached and the previous lesson has enough stars. */
export function isUnlocked(lesson: Lesson, records: Records, realm: number): boolean {
  if (lesson.realm > realm) return false
  if (lesson.index === 0) return true
  const prev = LESSONS.find((l) => l.realm === lesson.realm && l.index === lesson.index - 1)!
  return (records.get(prev.id)?.bestStars ?? 0) >= UNLOCK_STARS
}

/** First lesson in the realm that is unlocked but not yet at UNLOCK_STARS (or the Tribulation). */
export function nextLesson(realm: number, records: Records, reached: number): Lesson | undefined {
  return lessonsInRealm(realm).find((l) => isUnlocked(l, records, reached) && (l.kind === 'tribulation' ? !records.get(l.id)?.passed : (records.get(l.id)?.bestStars ?? 0) < UNLOCK_STARS))
}
