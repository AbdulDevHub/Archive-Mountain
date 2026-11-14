import { useEffect, useState } from 'react'
import { REALMS } from '../logic/cultivation'
import { breakthroughTimeline, useUI } from '../store'

type Phase = 'storm' | 'flash' | 'rise' | 'title'

/** DOM half of the breakthrough cinematic: storm caption, white flash, then the realm title card. */
export function BreakthroughOverlay({ onDone }: { onDone: (to: number) => void }) {
  const b = useUI((s) => s.breakthrough)
  const end = useUI((s) => s.endBreakthrough)
  const [phase, setPhase] = useState<Phase>('storm')

  useEffect(() => {
    if (!b) return
    const tl = breakthroughTimeline(b.from, b.to)
    const elapsed = (performance.now() - b.startedAt) / 1000
    const at = (s: number, fn: () => void) => setTimeout(fn, Math.max(0, (s - elapsed) * 1000))
    setPhase('storm')
    const timers = [
      at(tl.flashAt, () => setPhase('flash')),
      at(tl.stormEnd, () => setPhase('rise')),
      at(tl.riseEnd - 0.4, () => setPhase('title')),
      at(tl.end, () => {
        onDone(b.to)
        end()
      }),
    ]
    return () => timers.forEach(clearTimeout)
  }, [b, end, onDone])

  if (!b) return null
  const realm = REALMS[b.to]
  return (
    <div className={`bt bt-${phase}`} aria-live="assertive">
      <div className="bt-flash" />
      {phase === 'storm' && <p className="bt-caption">The heavens answer. Tribulation lightning gathers…</p>}
      {phase === 'title' && (
        <div className="bt-card">
          <p className="bt-eyebrow">Breakthrough</p>
          <h2>
            {realm.name}
            <span className="zh">{realm.zh}</span>
          </h2>
          <p>{realm.blurb}</p>
        </div>
      )}
      <button className="btn ghost small bt-skip" onClick={() => { onDone(b.to); end() }}>
        Skip
      </button>
    </div>
  )
}
