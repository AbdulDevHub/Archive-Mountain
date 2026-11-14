import { useMemo } from 'react'
import type { Session } from '../logic/progress'
import { byPhysicalKey, mergeStats, trend, weaknesses } from '../logic/stats'
import { Keyboard } from './Keyboard'
import { physical } from '../logic/keyboard'

/** Enough data before weak-key analysis means anything. */
export const MIN_KEYSTROKES = 150

export function weakFrom(sessions: Session[], allowed: string) {
  const keys = mergeStats(...sessions.map((s) => s.keys))
  const pairs = mergeStats(...sessions.map((s) => s.pairs))
  return {
    keys: weaknesses(keys, { allowed, minSamples: 12 }).slice(0, 5),
    pairs: weaknesses(pairs, { allowed, minSamples: 8 }).slice(0, 4),
    total: Object.values(keys).reduce((a, s) => a + s.hits + s.errors, 0),
  }
}

/** Heat-coloured keyboard of your error rates, weakest keys/pairs and a 7-day trend. */
export function MeridianMap({ sessions, today, allowed, onMeditate, onClose }: { sessions: Session[]; today: string; allowed: string; onMeditate: () => void; onClose: () => void }) {
  const heat = useMemo(() => byPhysicalKey(mergeStats(...sessions.map((s) => s.keys))), [sessions])
  const weak = useMemo(() => weakFrom(sessions, allowed), [sessions, allowed])
  const days = useMemo(() => trend(sessions, today, weak.keys.map((w) => physical(w.id))), [sessions, today, weak.keys])
  const enough = weak.total >= MIN_KEYSTROKES
  const max = Math.max(0.05, ...days.map((d) => d.rate ?? 0))

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal wide" role="dialog" aria-modal="true" aria-labelledby="map-title" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
        <h2 id="map-title">Meridian map</h2>
        <p className="muted">Where your qi flows freely, and where it is blocked. Cool keys are steady; hot keys slip often.</p>
        <Keyboard heat={heat} />

        {!enough ? (
          <p className="notice">Type about {MIN_KEYSTROKES - weak.total} more characters in any lesson and your weak keys will show here.</p>
        ) : (
          <div className="map-grid">
            <section>
              <h3>Blocked meridians</h3>
              <ol className="weak-list">
                {weak.keys.map((w) => (
                  <li key={w.id}>
                    <kbd>{w.id === ' ' ? 'space' : w.id}</kbd>
                    <span>{(w.errorRate * 100).toFixed(1)}% errors</span>
                    <span className="muted">{w.avgMs ? `${Math.round(w.avgMs)} ms` : ''}</span>
                  </li>
                ))}
              </ol>
              {weak.pairs.length > 0 && (
                <p className="muted">
                  Tangled pairs:{' '}
                  {weak.pairs.map((p) => (
                    <kbd key={p.id}>{p.id}</kbd>
                  ))}
                </p>
              )}
            </section>
            <section>
              <h3>Last 7 days</h3>
              <p className="muted small">Error rate on your weakest keys. Lower is better.</p>
              <svg className="trend" viewBox="0 0 140 60" role="img" aria-label="Weak-key error rate over the last 7 days">
                <line x1="0" x2="140" y1="50.5" y2="50.5" className="trend-base" />
                <text x="0" y="6" textAnchor="start">
                  {Math.round(max * 100)}%
                </text>
                {days.map((d, i) => {
                  const h = d.rate === null ? 0 : Math.max(2, (d.rate / max) * 46)
                  return (
                    <g key={d.date}>
                      <rect x={i * 20 + 3} y={50 - h} width={14} height={h} rx={3} className={d.rate === null ? 'bar-empty' : 'bar'} />
                      <text x={i * 20 + 10} y={58} textAnchor="middle">
                        {d.date.slice(8)}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </section>
          </div>
        )}

        <div className="row end">
          <button className="btn ghost" onClick={onClose}>
            Close
          </button>
          <button className="btn gold" onClick={onMeditate} autoFocus>
            Meditate on weak keys
          </button>
        </div>
      </div>
    </div>
  )
}
