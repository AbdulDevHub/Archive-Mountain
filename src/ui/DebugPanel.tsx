import { db, setMeta } from '../data/db'
import { REALMS, MAX_REALM, type CultivationState } from '../logic/cultivation'
import { useUI } from '../store'

/** `?debug` tools: add qi, force/replay a breakthrough, peek at locked realms. */
export function DebugPanel({ state, today, onSeen }: { state: CultivationState; today: string; onSeen: (r: number) => void }) {
  const add = (qi: number) => db.logs.add({ id: crypto.randomUUID(), habitId: `__debug-${crypto.randomUUID()}`, date: today, qi })
  const toNext = () => {
    if (state.realm >= MAX_REALM) return
    // The streak multiplier may not apply to this log, so add the full gap.
    add(REALMS[state.realm + 1].threshold - state.qi + 1)
  }
  const clear = () => db.logs.filter((l) => l.habitId.startsWith('__debug')).delete()
  const replay = async () => {
    if (state.realm === 0) return
    await setMeta('seenRealm', state.realm - 1)
    onSeen(state.realm - 1)
  }
  return (
    <div className="debug">
      <strong>debug</strong>
      <button onClick={() => add(100)}>+100 qi</button>
      <button onClick={toNext}>Next realm</button>
      <button onClick={replay}>Replay breakthrough</button>
      <button onClick={() => useUI.setState({ maxView: MAX_REALM })}>Peek all</button>
      <button onClick={clear}>Clear debug qi</button>
    </div>
  )
}
