import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useCultivation } from './data/useCultivation'
import { getMeta, setMeta } from './data/db'
import { useUI } from './store'
import { Hud } from './ui/Hud'
import { HabitPanel } from './ui/HabitPanel'
import { RealmRail } from './ui/RealmRail'
import { Settings } from './ui/Settings'
import { BreakthroughOverlay } from './ui/BreakthroughOverlay'
import { DebugPanel } from './ui/DebugPanel'

const World = lazy(() => import('./scene/World').then((m) => ({ default: m.World })))
const DEBUG = new URLSearchParams(window.location.search).has('debug')

export default function App() {
  const { habits, logs, today, state, ready } = useCultivation()
  const [seen, setSeen] = useState<number | null>(null)
  const [settings, setSettings] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const viewRealm = useUI((s) => s.viewRealm)
  const breakthrough = useUI((s) => s.breakthrough)
  const placed = useRef(false)

  useEffect(() => {
    getMeta<number>('seenRealm', -1).then(setSeen)
  }, [])

  // Sync the world with the computed realm; play a breakthrough when it rose since last seen.
  useEffect(() => {
    if (!ready || seen === null) return
    const ui = useUI.getState()
    if (ui.breakthrough) return
    if (state.realm > seen && seen >= 0) {
      ui.setMaxView(seen)
      ui.startBreakthrough(seen, state.realm)
      placed.current = true
      return
    }
    // seenRealm only ever rises: undoing a completion must not re-lock a realm or replay its cinematic.
    if (seen < 0 || state.realm > seen) {
      setMeta('seenRealm', state.realm)
      setSeen(state.realm)
    }
    const reached = Math.max(seen, state.realm)
    if (!placed.current) {
      useUI.setState({ viewRealm: reached, maxView: reached, cultivatorRealm: reached })
      placed.current = true
    } else {
      ui.setMaxView(reached)
      useUI.setState({ cultivatorRealm: reached })
    }
  }, [ready, seen, state.realm])

  useEffect(() => {
    const dispersal = state.missedRun >= 2 ? Math.min(1, (state.missedRun - 1) / 5) : 0
    useUI.setState({ dispersal, progress: state.progress })
  }, [state.missedRun, state.progress])

  const onBreakthroughDone = useCallback((to: number) => {
    setMeta('seenRealm', to)
    setSeen(to)
  }, [])

  return (
    <div className="app">
      <Suspense fallback={<div className="world-fallback" />}>
        <World />
      </Suspense>

      {ready && (
        <div className={`overlay${breakthrough ? ' hidden' : ''}`}>
          <Hud state={state} viewRealm={viewRealm} />
          <RealmRail />
          <HabitPanel habits={habits} logs={logs} today={today} multiplier={state.multiplier} open={panelOpen} onToggleOpen={() => setPanelOpen((o) => !o)} />
          <button className="icon-btn settings-btn" onClick={() => setSettings(true)} aria-label="Settings">
            <svg viewBox="0 0 24 24" aria-hidden>
              <circle cx="12" cy="12" r="3.2" />
              <path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3L5.5 5.5" />
            </svg>
          </button>
          <p className="hint">↑ ↓ or mouse wheel to travel between realms</p>
          {DEBUG && <DebugPanel state={state} today={today} onSeen={setSeen} />}
        </div>
      )}

      <BreakthroughOverlay onDone={onBreakthroughDone} />
      {settings && <Settings onClose={() => setSettings(false)} />}
    </div>
  )
}
