/** IndexedDB storage (Dexie): lesson records, typing sessions and meta, plus JSON backup. */
import Dexie, { type EntityTable } from 'dexie'
import type { Lesson, LessonRecord } from '../logic/curriculum'
import type { Session } from '../logic/progress'
import { applySession } from '../logic/progress'

export interface Meta {
  key: string
  value: unknown
}

export const db = new Dexie('ascension') as Dexie & {
  lessons: EntityTable<LessonRecord, 'id'>
  sessions: EntityTable<Session, 'id'>
  meta: EntityTable<Meta, 'key'>
}

db.version(1).stores({ habits: 'id, archived', logs: 'id, habitId, date, &[habitId+date]', meta: 'key' })
// v2: the habit tracker became a typing course; habit tables are dropped (no real data existed).
db.version(2)
  .stores({ habits: null, logs: null, lessons: 'id', sessions: 'id, date, lessonId', meta: 'key' })
  .upgrade((tx) => tx.table('meta').delete('seenRealm'))

/** Saves a finished session and updates the lesson's best record in one transaction. */
export async function recordSession(lesson: Lesson, session: Omit<Session, 'id'>): Promise<Session> {
  const full: Session = { ...session, id: crypto.randomUUID() }
  await db.transaction('rw', db.sessions, db.lessons, async () => {
    await db.sessions.add(full)
    if (lesson.kind !== 'meditation') {
      const prev = await db.lessons.get(lesson.id)
      await db.lessons.put(applySession(prev, lesson, full))
    }
  })
  return full
}

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const row = await db.meta.get(key)
  return row ? (row.value as T) : fallback
}

export async function setMeta(key: string, value: unknown) {
  await db.meta.put({ key, value })
}

export interface Backup {
  app: 'ascension'
  version: 2
  exportedAt: string
  lessons: LessonRecord[]
  sessions: Session[]
  meta: Meta[]
}

export async function exportBackup(): Promise<Backup> {
  const [lessons, sessions, meta] = await Promise.all([db.lessons.toArray(), db.sessions.toArray(), db.meta.toArray()])
  return { app: 'ascension', version: 2, exportedAt: new Date().toISOString(), lessons, sessions, meta }
}

export function parseBackup(text: string): Backup {
  const data = JSON.parse(text) as Partial<Backup>
  if (data.app !== 'ascension' || data.version !== 2 || !Array.isArray(data.lessons) || !Array.isArray(data.sessions)) {
    throw new Error('Not an Ascension typing backup file.')
  }
  return { ...data, meta: Array.isArray(data.meta) ? data.meta : [] } as Backup
}

/** Replaces all data with the backup. */
export async function importBackup(backup: Backup) {
  await db.transaction('rw', db.lessons, db.sessions, db.meta, async () => {
    await Promise.all([db.lessons.clear(), db.sessions.clear(), db.meta.clear()])
    await db.lessons.bulkAdd(backup.lessons)
    await db.sessions.bulkAdd(backup.sessions)
    await db.meta.bulkAdd(backup.meta)
  })
}
