import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { cultivate } from '../logic/cultivation'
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

/** Live habits + logs from IndexedDB and the cultivation state derived from them. */
export function useCultivation() {
  const habits = useLiveQuery(() => db.habits.toArray(), [])
  const logs = useLiveQuery(() => db.logs.toArray(), [])
  const today = useToday()
  const state = useMemo(() => cultivate(habits ?? [], logs ?? [], today), [habits, logs, today])
  return { habits: habits ?? [], logs: logs ?? [], today, state, ready: habits !== undefined && logs !== undefined }
}
