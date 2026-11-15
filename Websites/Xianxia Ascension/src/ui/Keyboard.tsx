import { keyFor, ROWS, shiftFor, type KeyDef } from '../logic/keyboard'
import { errorRate } from '../logic/stats'
import type { StatMap } from '../logic/typing'

const isLetter = (c: string) => c >= 'a' && c <= 'z'

function label(key: KeyDef) {
  if (key.label) return <span className="kb-word">{key.label}</span>
  if (isLetter(key.base)) return key.base.toUpperCase()
  return (
    <>
      <span className="kb-shift">{key.shift}</span>
      <span>{key.base}</span>
    </>
  )
}

/**
 * On-screen keyboard. Guide mode: finger colours and the next key (and its Shift) glowing.
 * Heat mode: each key tinted by its error rate from `heat` (physical-key stats).
 */
export function Keyboard({ next, heat, allowed }: { next?: string; heat?: StatMap; allowed?: string }) {
  const target = next ? keyFor(next) : undefined
  const shift = next ? shiftFor(next) : null
  return (
    <div className={`kb${heat ? ' kb-heat' : ''}`} aria-hidden>
      {ROWS.map((row, i) => (
        <div className="kb-row" key={i} data-row={i}>
          {row.map((key) => {
            const id = key.base
            const active = target?.key.base === id || shift === id
            const taught = !allowed || key.label || allowed.includes(id) || (key.shift !== undefined && allowed.includes(key.shift))
            let style: React.CSSProperties | undefined
            let title: string | undefined
            if (heat) {
              const s = heat[id]
              const n = s ? s.hits + s.errors : 0
              const rate = s && n >= 5 ? errorRate(s) : null
              // 0% → cool jade, 15%+ → hot red
              const t = rate === null ? 0 : Math.min(1, rate / 0.15)
              style = rate === null ? undefined : { background: `color-mix(in oklab, #5fd0b4 ${Math.round((1 - t) * 100)}%, #ff4d3d)`, color: '#0c0e16' }
              title = rate === null ? 'Not enough data' : `${(rate * 100).toFixed(1)}% errors · ${n} presses`
            }
            return (
              <div
                key={id}
                className={`kb-key f-${key.finger}${active ? ' kb-next' : ''}${taught ? '' : ' kb-dim'}`}
                style={{ flexGrow: key.width ?? 1, ...style }}
                title={title}
              >
                {label(key)}
                {(id === 'f' || id === 'j') && <span className="kb-bump" />}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
