import { db, recordSession, setMeta } from '../data/db'
import { lessonsInRealm, MAX_REALM, nextLesson, type Records } from '../logic/curriculum'
import type { Progress } from '../logic/progress'
import { useUI } from '../store'

/** `?debug` tools: pass lessons / Tribulations, replay a breakthrough, peek at sealed realms, reset. */
export function DebugPanel({ progress, records, today, onSeen }: { progress: Progress; records: Records; today: string; onSeen: (r: number) => void }) {
  const fake = (lessonId: string, passed = false) => ({ lessonId, realm: progress.realm, date: today, wpm: 60, acc: 1, chars: 100, durationMs: 20000, stars: 5, qi: 25, passed, keys: {}, pairs: {} })

  const passLesson = async () => {
    const l = nextLesson(progress.realm, records, progress.realm)
    if (l && l.kind !== 'tribulation') await recordSession(l, fake(l.id))
  }
  const passTrib = async () => {
    for (const l of lessonsInRealm(progress.realm)) await recordSession(l, fake(l.id, l.kind === 'tribulation'))
  }
  const replay = async () => {
    if (progress.realm === 0) return
    await setMeta('seenRealm', progress.realm - 1)
    onSeen(progress.realm - 1)
  }
  const reset = async () => {
    await Promise.all([db.lessons.clear(), db.sessions.clear(), db.meta.clear()])
    window.location.reload()
  }
  return (
    <div className="debug">
      <strong>debug</strong>
      <button onClick={passLesson}>Pass lesson</button>
      <button onClick={passTrib}>Pass Tribulation</button>
      <button onClick={replay}>Replay breakthrough</button>
      <button onClick={() => useUI.setState({ maxView: MAX_REALM })}>Peek all</button>
      <button onClick={reset}>Reset all</button>
    </div>
  )
}
