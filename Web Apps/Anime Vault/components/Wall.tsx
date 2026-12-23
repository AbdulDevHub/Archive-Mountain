"use client"

/**
 * The vault's round wall. The visitor stands in the middle of a ring of covers
 * and turns it by dragging, with the arrow keys, or by letting "Surprise Me" spin it.
 * React draws the covers once; the turning itself only touches CSS transforms.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react"
import { shapeOf, titleOf, type Anime } from "@/lib/anilist"
import { Score } from "./Card"
import { Icon } from "./Icons"

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4)
const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches

export function Wall({ anime, onOpen }: { anime: Anime[]; onOpen: (id: number) => void }) {
  const count = anime.length
  const step = 360 / Math.max(count, 1)
  const [active, setActive] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const ring = useRef<HTMLDivElement>(null)
  const angle = useRef(0)
  const frame = useRef(0)
  const drag = useRef({ on: false, x: 0, moved: 0, speed: 0, at: 0 })

  /** Turn the ring to an angle, hide what is behind the visitor, and note which cover is in front */
  const place = useCallback(
    (next: number) => {
      angle.current = next
      const el = ring.current
      if (!el || !count) return
      el.style.setProperty("--turn", `${next}deg`)
      for (let i = 0; i < count; i++) {
        const away = Math.abs(((((next - i * step) % 360) + 540) % 360) - 180)
        ;(el.children[i] as HTMLElement).style.visibility = away > 82 ? "hidden" : ""
      }
      setActive(((Math.round(next / step) % count) + count) % count)
    },
    [count, step],
  )

  const turnTo = useCallback(
    (target: number, duration: number, done?: () => void) => {
      cancelAnimationFrame(frame.current)
      if (isStill()) {
        place(target)
        done?.()
        return
      }
      const from = angle.current
      const start = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / duration))
        place(from + (target - from) * easeOut(t))
        if (t < 1) frame.current = requestAnimationFrame(tick)
        else done?.()
      }
      frame.current = requestAnimationFrame(tick)
    },
    [place],
  )

  // The wall swings into place once, when it first appears
  useEffect(() => {
    place(isStill() ? 0 : -50)
    turnTo(0, 1400)
    return () => {
      cancelAnimationFrame(frame.current)
      setSpinning(false)
    }
  }, [place, turnTo])

  // Fresh data can swap or reorder the covers, so work out again which ones are behind the visitor
  const latest = useRef(anime)
  useEffect(() => {
    latest.current = anime
    place(angle.current)
  }, [anime, place])

  const nearest = () => Math.round(angle.current / step)
  const go = (by: number) => turnTo((nearest() + by) * step, 450)

  const surprise = () => {
    // Never the cover already in front
    const pick = nearest() + count * 2 + 1 + Math.floor(Math.random() * (count - 1))
    setSpinning(true)
    turnTo(pick * step, 2400, () => {
      setSpinning(false)
      const chosen = ((pick % count) + count) % count
      // Spinning switched the button off, which dropped its focus; closing the title returns here
      ;(ring.current?.children[chosen] as HTMLElement | undefined)?.focus({ preventScroll: true })
      onOpen(latest.current[chosen].id)
    })
  }

  // ---------- Dragging ----------

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || spinning) return
    cancelAnimationFrame(frame.current)
    drag.current = { on: true, x: e.clientX, moved: 0, speed: 0, at: performance.now() }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d.on) return
    // The button was let go outside the wall
    if (!e.buttons) return onPointerUp()
    const dx = e.clientX - d.x
    d.moved += Math.abs(dx)
    // Capture only once it is clearly a drag, so a plain click still reaches the cover
    if (d.moved > 6 && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId)
    const radius = (ring.current?.firstElementChild as HTMLElement | null)?.offsetWidth ?? 200
    const turned = (-dx * 180) / (Math.PI * radius * 3.15)
    const now = performance.now()
    d.speed = d.speed * 0.6 + (turned / Math.max(1, now - d.at)) * 0.4
    d.x = e.clientX
    d.at = now
    place(angle.current + turned)
  }
  const onPointerUp = () => {
    const d = drag.current
    if (!d.on) return
    d.on = false
    if (d.moved <= 6) return
    // Coast a little, then settle with a cover in front
    const coast = performance.now() - d.at > 80 ? 0 : d.speed * 260
    turnTo(Math.round((angle.current + coast) / step) * step, 700)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (spinning || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return
    e.preventDefault()
    go(e.key === "ArrowRight" ? 1 : -1)
  }

  // Keep keyboard focus on the cover in front while the arrow keys turn the wall
  useEffect(() => {
    const el = ring.current
    if (el?.contains(document.activeElement)) (el.children[active] as HTMLElement).focus({ preventScroll: true })
  }, [active])

  const front = anime[active]

  return (
    <section className="hero" aria-label="Trending now" style={{ "--tint": front?.coverImage.color ?? undefined } as CSSProperties}>
      <h1 className="hero__title">Find Your Next Anime</h1>
      <div className="wall" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onKeyDown={onKeyDown}>
        <div className="wall__ring" ref={ring} role="group" aria-label="Trending anime. Use the left and right arrow keys to turn the wall.">
          {anime.map((a, i) => (
            <button
              type="button"
              key={a.id}
              className="wall__cover"
              tabIndex={i === active ? 0 : -1}
              aria-label={titleOf(a)}
              style={{ "--at": `${-i * step}deg`, backgroundColor: a.coverImage.color ?? undefined } as CSSProperties}
              onClick={(e) => {
                // The click that ends a drag is not a choice; a key press (detail 0) always is
                if ((e.detail && drag.current.moved > 6) || spinning) return
                onOpen(a.id)
              }}
            >
              <img src={a.coverImage.extraLarge} alt="" width={230} height={345} draggable={false} />
            </button>
          ))}
        </div>
      </div>
      <div className="hero__front">
        <button type="button" className="round" aria-label="Previous anime" disabled={spinning || !count} onClick={() => go(-1)}>
          <Icon name="left" />
        </button>
        <p className="hero__name">
          <span className="hero__what">{front ? titleOf(front) : "Opening the vault"}</span>
          {front && (
            <span className="hero__meta">
              {shapeOf(front)} <Score anime={front} />
            </span>
          )}
        </p>
        <button type="button" className="round" aria-label="Next anime" disabled={spinning || !count} onClick={() => go(1)}>
          <Icon name="right" />
        </button>
      </div>
      <button type="button" className="button button--primary" disabled={spinning || count < 2} onClick={surprise}>
        <span className={spinning ? "is-turning" : undefined}>
          <Icon name="dial" />
        </span>
        Surprise Me
      </button>
    </section>
  )
}
