import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { addHabit, db, deleteHabit, exportBackup, importBackup, parseBackup, setMeta, toggleDone } from './db'

beforeEach(async () => {
  await Promise.all([db.habits.clear(), db.logs.clear(), db.meta.clear()])
})

describe('db', () => {
  it('toggles a completion on and off', async () => {
    const id = await addHabit('Read', 'major', { kind: 'daily' })
    const h = (await db.habits.get(id))!
    expect(await toggleDone(h, '2026-02-01')).toBe(true)
    expect(await db.logs.count()).toBe(1)
    expect((await db.logs.toArray())[0].qi).toBe(15)
    expect(await toggleDone(h, '2026-02-01')).toBe(false)
    expect(await db.logs.count()).toBe(0)
  })

  it('deleting a habit removes its logs', async () => {
    const id = await addHabit('Run', 'minor', { kind: 'weekly', times: 3 })
    await toggleDone((await db.habits.get(id))!, '2026-02-01')
    await deleteHabit(id)
    expect(await db.logs.count()).toBe(0)
  })

  it('round-trips a backup', async () => {
    const id = await addHabit('Meditate', 'minor', { kind: 'daily' })
    await toggleDone((await db.habits.get(id))!, '2026-02-01')
    await setMeta('seenRealm', 2)
    const text = JSON.stringify(await exportBackup())
    await Promise.all([db.habits.clear(), db.logs.clear(), db.meta.clear()])
    await importBackup(parseBackup(text))
    expect(await db.habits.count()).toBe(1)
    expect(await db.logs.count()).toBe(1)
    expect((await db.meta.get('seenRealm'))?.value).toBe(2)
  })

  it('rejects files that are not backups', () => {
    expect(() => parseBackup('{"foo":1}')).toThrow()
  })
})
