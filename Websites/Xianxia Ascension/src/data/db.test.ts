import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, exportBackup, importBackup, parseBackup, recordSession, setMeta } from './db'
import { lessonsInRealm, meditationLesson, realmFromRecords } from '../logic/curriculum'
import { toRecords, type Session } from '../logic/progress'

const base: Omit<Session, 'id' | 'lessonId'> = { realm: 0, date: '2026-03-01', wpm: 18, acc: 0.95, chars: 160, durationMs: 50000, stars: 3, qi: 20, passed: false, keys: { f: { hits: 10, errors: 1, time: 2000, timed: 9 } }, pairs: {} }

beforeEach(async () => {
  await Promise.all([db.lessons.clear(), db.sessions.clear(), db.meta.clear()])
})

describe('db', () => {
  it('records sessions and keeps the best result per lesson', async () => {
    const lesson = lessonsInRealm(0)[0]
    await recordSession(lesson, { ...base, lessonId: lesson.id })
    await recordSession(lesson, { ...base, lessonId: lesson.id, stars: 2, wpm: 10 })
    expect(await db.sessions.count()).toBe(2)
    expect(await db.lessons.get(lesson.id)).toMatchObject({ bestStars: 3, bestWpm: 18, attempts: 2 })
  })

  it('meditation sessions do not create lesson records', async () => {
    await recordSession(meditationLesson(0), { ...base, lessonId: 'meditation' })
    expect(await db.lessons.count()).toBe(0)
    expect(await db.sessions.count()).toBe(1)
  })

  it('a passed Tribulation raises the realm', async () => {
    const trib = lessonsInRealm(0).at(-1)!
    await recordSession(trib, { ...base, lessonId: trib.id, passed: true })
    expect(realmFromRecords(toRecords(await db.lessons.toArray())).realm).toBe(1)
  })

  it('round-trips a backup', async () => {
    const lesson = lessonsInRealm(0)[0]
    await recordSession(lesson, { ...base, lessonId: lesson.id })
    await setMeta('seenRealm', 2)
    const text = JSON.stringify(await exportBackup())
    await Promise.all([db.lessons.clear(), db.sessions.clear(), db.meta.clear()])
    await importBackup(parseBackup(text))
    expect(await db.lessons.count()).toBe(1)
    expect((await db.sessions.toArray())[0].keys.f.hits).toBe(10)
    expect((await db.meta.get('seenRealm'))?.value).toBe(2)
  })

  it('rejects files that are not typing backups', () => {
    expect(() => parseBackup('{"app":"ascension","version":1,"habits":[],"logs":[]}')).toThrow()
  })
})
