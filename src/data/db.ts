/** IndexedDB storage (Dexie): habits, completion logs and a small meta table, plus JSON backup. */
import Dexie, { type EntityTable } from 'dexie'
import { QI, type Habit, type Log, type Schedule, type Weight } from '../logic/cultivation'
import { toKey, type DateKey } from '../logic/dates'

export interface Meta {
  key: string
  value: unknown
}

export const db = new Dexie('ascension') as Dexie & {
  habits: EntityTable<Habit, 'id'>
  logs: EntityTable<Log, 'id'>
  meta: EntityTable<Meta, 'key'>
}

db.version(1).stores({
  habits: 'id, archived',
  logs: 'id, habitId, date, &[habitId+date]',
  meta: 'key',
})

const uid = () => crypto.randomUUID()

export async function addHabit(name: string, weight: Weight, schedule: Schedule): Promise<string> {
  const id = uid()
  await db.habits.add({ id, name: name.trim(), weight, schedule, createdAt: toKey(), archived: false })
  return id
}

export async function updateHabit(id: string, changes: Partial<Omit<Habit, 'id' | 'createdAt'>>) {
  await db.habits.update(id, changes)
}

/** Archive keeps history (qi already earned); delete also removes the habit's logs. */
export async function archiveHabit(id: string, archived = true) {
  await db.habits.update(id, { archived, archivedAt: archived ? toKey() : undefined })
}

export async function deleteHabit(id: string) {
  await db.transaction('rw', db.habits, db.logs, async () => {
    await db.logs.where('habitId').equals(id).delete()
    await db.habits.delete(id)
  })
}

/** Toggles a habit's completion on `date`. Returns true when it is now done. */
export async function toggleDone(habit: Habit, date: DateKey = toKey()): Promise<boolean> {
  return db.transaction('rw', db.logs, async () => {
    const existing = await db.logs.where({ habitId: habit.id, date }).first()
    if (existing) {
      await db.logs.delete(existing.id)
      return false
    }
    await db.logs.add({ id: uid(), habitId: habit.id, date, qi: QI[habit.weight] })
    return true
  })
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
  version: 1
  exportedAt: string
  habits: Habit[]
  logs: Log[]
  meta: Meta[]
}

export async function exportBackup(): Promise<Backup> {
  const [habits, logs, meta] = await Promise.all([db.habits.toArray(), db.logs.toArray(), db.meta.toArray()])
  return { app: 'ascension', version: 1, exportedAt: new Date().toISOString(), habits, logs, meta }
}

export function parseBackup(text: string): Backup {
  const data = JSON.parse(text) as Partial<Backup>
  if (data.app !== 'ascension' || data.version !== 1 || !Array.isArray(data.habits) || !Array.isArray(data.logs)) {
    throw new Error('Not an Ascension backup file.')
  }
  return { ...data, meta: Array.isArray(data.meta) ? data.meta : [] } as Backup
}

/** Replaces all data with the backup. */
export async function importBackup(backup: Backup) {
  await db.transaction('rw', db.habits, db.logs, db.meta, async () => {
    await Promise.all([db.habits.clear(), db.logs.clear(), db.meta.clear()])
    await db.habits.bulkAdd(backup.habits)
    await db.logs.bulkAdd(backup.logs)
    await db.meta.bulkAdd(backup.meta)
  })
}
