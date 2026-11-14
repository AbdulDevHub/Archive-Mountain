import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Lesson } from '../logic/curriculum'
import { accuracy, wpm } from '../logic/scoring'
import { createTyping, press, type TypingState } from '../logic/typing'
import { useUI } from '../store'
import { Keyboard } from './Keyboard'

/** The lesson in progress: text with a cursor, live speed/accuracy and the guide keyboard. */
export function TypingCard({ lesson, text, onFinish, onQuit }: { lesson: Lesson; text: string; onFinish: (s: TypingState) => void; onQuit: () => void }) {
  const [state, setState] = useState(() => createTyping(text))
  const stateRef = useRef(state)
  const [now, setNow] = useState(() => performance.now())
  const box = useRef<HTMLDivElement>(null)
  const cur = useRef<HTMLSpanElement>(null)
  const finished = useRef(false)

  useEffect(() => {
    let done: ReturnType<typeof setTimeout> | undefined
    const onKey = (e: KeyboardEvent) => {
      // AltGr (Ctrl+Alt on Windows) produces real characters on non-US layouts.
      if ((e.ctrlKey || e.metaKey || e.altKey) && !e.getModifierState('AltGraph')) return
      if (e.repeat) return
      if (finished.current) {
        e.preventDefault()
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        onQuit()
        return
      }
      if (e.key.length !== 1) return
      e.preventDefault()
      const prev = stateRef.current
      const next = press(prev, e.key, performance.now())
      stateRef.current = next
      setState(next)
      if (next.pos > prev.pos) useUI.getState().spark()
      else if (next.errors > prev.errors && !prev.missed) useUI.getState().flicker()
      if (next.finishedAt !== null) {
        finished.current = true
        // Let the last character render before the results appear.
        done = setTimeout(() => onFinish(next), 250)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      clearTimeout(done)
    }
  }, [onFinish, onQuit])

  // Live numbers tick while typing.
  useEffect(() => {
    const id = setInterval(() => setNow(performance.now()), 250)
    return () => clearInterval(id)
  }, [])

  // Keep the cursor's line in view (the box shows three lines).
  useLayoutEffect(() => {
    const b = box.current
    const c = cur.current
    if (!b || !c) return
    // Snap to whole lines: keep the cursor on the middle line once past the first.
    const line = parseFloat(getComputedStyle(b).lineHeight) || 44
    const row = Math.round(c.offsetTop / line)
    b.scrollTo({ top: Math.max(0, row - 1) * line, behavior: 'smooth' })
  }, [state.pos])

  const words = useMemo(() => {
    const out: { start: number; chars: string }[] = []
    let i = 0
    for (const part of text.split(/( )/)) {
      if (part) out.push({ start: i, chars: part })
      i += part.length
    }
    return out
  }, [text])

  const mistakes = useMemo(() => new Set(state.mistakes), [state.mistakes])
  const speed = wpm(state, now)
  const acc = accuracy(state)
  const next = text[state.pos]

  return (
    <section className="typing" aria-label={`Lesson: ${lesson.title}`}>
      <header className="typing-head">
        <div>
          <p className="eyebrow">{lesson.kind === 'tribulation' ? 'Tribulation' : lesson.kind === 'meditation' ? 'Meditation' : `Lesson ${lesson.index + 1}`}</p>
          <h2>{lesson.title}</h2>
        </div>
        <div className="typing-stats" aria-live="off">
          <span>
            <b>{Math.round(speed)}</b> wpm
          </span>
          <span>
            <b>{Math.round(acc * 100)}</b>% acc
          </span>
          {lesson.pass && (
            <span className="muted">
              need {lesson.pass.wpm} wpm · {Math.round(lesson.pass.acc * 100)}%
            </span>
          )}
        </div>
      </header>

      <div className="typing-text" ref={box}>
        {words.map((w) => (
          <span key={w.start} className={w.chars === ' ' ? 'tw-space' : 'tw-word'}>
            {[...w.chars].map((ch, k) => {
              const i = w.start + k
              const cls = i < state.pos ? (mistakes.has(i) ? 'ch done was-miss' : 'ch done') : i === state.pos ? `ch cur${state.missed ? ' miss' : ''}` : 'ch'
              return (
                <span key={i} ref={i === state.pos ? cur : undefined} className={cls}>
                  {ch}
                </span>
              )
            })}
          </span>
        ))}
      </div>

      <div className="typing-progress" style={{ width: `${(state.pos / text.length) * 100}%` }} />
      <Keyboard next={next} allowed={lesson.allowed} />
      <p className="typing-hint muted">
        {state.startedAt === null ? 'Start typing when ready. ' : ''}Esc to leave the lesson.
      </p>
    </section>
  )
}
