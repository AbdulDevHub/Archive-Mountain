import { db, recordSession, setMeta } from '../data/db'
import { LESSONS, lessonsInRealm, MAX_REALM, nextLesson, type Records } from '../logic/curriculum'
import type { Progress } from '../logic/progress'
import { useUI } from '../store'

/** `?debug` tools: pass lessons / Tribulations, jump to the ending, replay a breakthrough or the ascension, peek at sealed realms, reset. */
export function DebugPanel({ progress, records, today, onSeen, onAscensionSeen }: { progress: Progress; records: Records; today: string; onSeen: (r: number) => void; onAscensionSeen: (seen: boolean) => void }) {
  const fake = (lessonId: string, passed = false, realm = progress.realm) => ({ lessonId, realm, date: today, wpm: 60, acc: 1, chars: 100, durationMs: 20000, stars: 5, qi: 25, passed, keys: {}, pairs: {} })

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
  // Passes every lesson in every realm, skipping the breakthroughs, so the ending plays next.
  const ascend = async () => {
    await setMeta('seenRealm', MAX_REALM)
    await setMeta('ascensionSeen', false)
    // Mark the summit as seen first so the rising realm doesn't trigger breakthroughs on the way.
    onSeen(MAX_REALM)
    for (const l of LESSONS) await recordSession(l, fake(l.id, l.kind === 'tribulation', l.realm))
    onAscensionSeen(false)
  }
  const replayAscension = async () => {
    if (!progress.ascended) return
    await setMeta('ascensionSeen', false)
    onAscensionSeen(false)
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
      <button onClick={ascend}>Ascend</button>
      <button onClick={replay}>Replay breakthrough</button>
      <button onClick={replayAscension}>Replay ascension</button>
      <button onClick={() => useUI.setState({ maxView: MAX_REALM })}>Peek all</button>
      <button onClick={reset}>Reset all</button>
    </div>
  )
}
