import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { progressFrom, toRecords } from '../logic/progress'
import { toKey } from '../logic/dates'

/** Today's date key; rolls over at local midnight (checked every 30 s). */
export function useToday(): string {
  const [today, setToday] = useState(toKey())
  useEffect(() => {
    const id = setInterval(() => setToday(toKey()), 30_000)
    return () => clearInterval(id)
  }, [])
  return today
}

/** Live lesson records + sessions from IndexedDB and the progress derived from them. */
export function useProgress() {
  const lessons = useLiveQuery(() => db.lessons.toArray(), [])
  const sessions = useLiveQuery(() => db.sessions.toArray(), [])
  const today = useToday()
  const records = useMemo(() => toRecords(lessons ?? []), [lessons])
  const progress = useMemo(() => progressFrom(records, sessions ?? [], today), [records, sessions, today])
  return { records, sessions: sessions ?? [], today, progress, ready: lessons !== undefined && sessions !== undefined }
}
