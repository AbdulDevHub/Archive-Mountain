import { useEffect, useRef } from 'react'
import { REALMS } from '../logic/cultivation'
import { useUI } from '../store'

/** Vertical realm navigator (top = highest). Arrow keys / PageUp/Down and the mouse wheel also move. */
export function RealmRail() {
  const viewRealm = useUI((s) => s.viewRealm)
  const maxView = useUI((s) => s.maxView)
  const setView = useUI((s) => s.setView)
  const step = useUI((s) => s.step)
  const lastWheel = useRef(0)

  useEffect(() => {
    const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target)) return
      if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        step(1)
        e.preventDefault()
      } else if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        step(-1)
        e.preventDefault()
      }
    }
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest?.('.panel, .modal')) return
      const now = performance.now()
      if (now - lastWheel.current < 900 || Math.abs(e.deltaY) < 8) return
      lastWheel.current = now
      step(e.deltaY < 0 ? 1 : -1) // wheel up = ascend
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('wheel', onWheel)
    }
  }, [step])

  return (
    <nav className="rail" aria-label="Realms">
      {[...REALMS].reverse().map((r) => {
        const locked = r.index > maxView
        const active = r.index === viewRealm
        return (
          <button
            key={r.index}
            className={`rail-dot${active ? ' active' : ''}${locked ? ' locked' : ''}`}
            onClick={() => setView(r.index)}
            disabled={locked}
            aria-current={active ? 'true' : undefined}
            aria-label={locked ? `${r.name} (locked)` : r.name}
            title={locked ? `${r.name} — sealed in cloud` : r.name}
          >
            <span className="rail-zh" aria-hidden>
              {locked ? '·' : r.zh.slice(0, 1)}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
