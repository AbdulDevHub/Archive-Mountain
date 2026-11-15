import { useEffect, useRef, useState } from 'react'
import type { Journey } from '../logic/progress'
import { ASCENSION, useUI } from '../store'

type Phase = 'storm' | 'flash' | 'rise' | 'card'

const fmt = (n: number) => n.toLocaleString('en-US')
const pct = (n: number) => `${(n * 100).toFixed(1)}%`
const longDate = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

/**
 * DOM half of the ascension ending (after the final Tribulation): storm caption, golden flash,
 * a rising caption while the 3D cultivator floats into the light, then the ending card with the journey's totals.
 * The card stays until closed (Enter, Esc or the button).
 */
export function AscensionOverlay({ journey, onClose }: { journey: Journey; onClose: () => void }) {
  const a = useUI((s) => s.ascension)
  const skip = useUI((s) => s.skipAscension)
  const [phase, setPhase] = useState<Phase>('storm')
  const closeBtn = useRef<HTMLButtonElement>(null)
  const armedAt = useRef(0)

  useEffect(() => {
    if (!a) {
      // Reset so a replay never flashes the previous card.
      setPhase('storm')
      return
    }
    const elapsed = (performance.now() - a.startedAt) / 1000
    const steps: [number, Phase][] = [
      [0, 'storm'],
      [ASCENSION.flashAt, 'flash'],
      [ASCENSION.stormEnd, 'rise'],
      [ASCENSION.cardAt, 'card'],
    ]
    // Start at the phase already reached (Skip moves startedAt forward), then schedule the rest.
    setPhase(steps.filter(([s]) => s <= elapsed).at(-1)![1])
    const timers = steps.filter(([s]) => s > elapsed).map(([s, p]) => setTimeout(() => setPhase(p), (s - elapsed) * 1000))
    return () => timers.forEach(clearTimeout)
  }, [a])

  // Keys close the card once it has been up for a moment, so a held Enter from the results card can't skip it.
  useEffect(() => {
    if (phase !== 'card') return
    closeBtn.current?.focus()
    armedAt.current = performance.now() + 900
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || performance.now() < armedAt.current) return
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, onClose])

  if (!a) return null
  // The button shares the arming delay, so a held Space from the last lesson can't dismiss the card.
  const close = () => {
    if (performance.now() >= armedAt.current) onClose()
  }
  return (
    <div className={`asc is-${phase}`} aria-live="assertive">
      <div className="asc-flash" />
      <div className="asc-glow" />
      {phase === 'storm' && <p className="bt-caption">The ninth bolt gathers above the summit…</p>}
      {phase === 'rise' && <p className="bt-caption asc-caption">The eclipse opens. The heavens step aside.</p>}
      {phase === 'card' && (
        <div className="asc-card" role="dialog" aria-modal="true" aria-labelledby="asc-title">
          <p className="bt-eyebrow">Ascension</p>
          <h2 id="asc-title">
            Immortal Ascended
            <span className="zh">飞升成仙</span>
          </h2>
          <p className="asc-epilogue">
            The last bolt falls and finds nothing left to break. Hands that once stumbled on the home row now move without thought, and every key answers like breath.
            {journey.firstDate && <> You began on {longDate(journey.firstDate)}.</>}
          </p>
          <dl className="asc-grid">
            <div>
              <dt>Days of practice</dt>
              <dd>{fmt(journey.days)}</dd>
            </div>
            <div>
              <dt>Keys typed</dt>
              <dd>{fmt(journey.chars)}</dd>
            </div>
            <div>
              <dt>Time cultivating</dt>
              <dd>{journey.minutes >= 120 ? `${(journey.minutes / 60).toFixed(1)} h` : `${journey.minutes} min`}</dd>
            </div>
            <div>
              <dt>Best speed</dt>
              <dd>{journey.bestWpm} wpm</dd>
            </div>
            <div>
              <dt>Final Tribulation</dt>
              <dd>{journey.final ? `${Math.round(journey.final.wpm)} wpm · ${pct(journey.final.acc)}` : '-'}</dd>
            </div>
            <div>
              <dt>Perfect lessons</dt>
              <dd>
                {journey.perfect.done} / {journey.perfect.total}
              </dd>
            </div>
          </dl>
          <p className="muted asc-next">The path does not end. Every lesson can still reach five stars, and Meditation keeps finding the keys that slip.</p>
          <button ref={closeBtn} className="btn gold" onClick={close}>
            Return to the summit <kbd>Enter</kbd>
          </button>
        </div>
      )}
      {phase !== 'card' && (
        <button className="btn ghost small bt-skip" onClick={skip}>
          Skip
        </button>
      )}
    </div>
  )
}
