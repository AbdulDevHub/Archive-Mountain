import { useEffect, useRef } from 'react'
import type { Lesson } from '../logic/curriculum'
import { MAX_REALM, UNLOCK_STARS } from '../logic/curriculum'
import { sound } from '../audio/engine'

export interface LessonResult {
  wpm: number
  acc: number
  stars: number
  qi: number
  passed: boolean
  durationMs: number
  /** Characters missed at least once, most-missed first. */
  missed: string[]
}

const Star = ({ on, delay }: { on: boolean; delay: number }) => (
  <svg viewBox="0 0 24 24" className={`star${on ? ' on' : ''}`} style={{ animationDelay: `${delay}ms` }} aria-hidden>
    <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" />
  </svg>
)

/** Results card after a lesson. Enter = continue, R = retry, Esc = back. */
export function Results({ lesson, result, canNext, onNext, onRetry, onClose }: { lesson: Lesson; result: LessonResult; canNext: boolean; onNext: () => void; onRetry: () => void; onClose: () => void }) {
  // Ignore keys for a moment so the last strokes of a fast finish don't trigger Retry.
  // Armed once per card; the latest handlers are read through a ref so re-renders don't re-arm.
  const armedAt = useRef(performance.now() + 700)
  const latest = useRef({ canNext, onNext, onRetry, onClose })
  latest.current = { canNext, onNext, onRetry, onClose }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (performance.now() < armedAt.current || e.repeat) return
      const h = latest.current
      if (e.key === 'Enter') {
        e.preventDefault()
        if (h.canNext) h.onNext()
        else h.onRetry()
      } else if (e.key === 'r' || e.key === 'R') h.onRetry()
      else if (e.key === 'Escape') h.onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const trib = lesson.kind === 'tribulation'
  const meditation = lesson.kind === 'meditation'
  // A rising pip for each star as it pops in (once per card).
  useEffect(() => {
    if (!meditation) sound.stars(result.stars)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const headline = trib
    ? result.passed
      ? 'Tribulation passed'
      : 'The heavens hold you back'
    : meditation
      ? 'Meditation complete'
      : result.stars >= UNLOCK_STARS
        ? 'Lesson mastered'
        : 'Keep practising'

  return (
    <div className="results" role="dialog" aria-modal="true" aria-labelledby="results-title">
      <p className="eyebrow">{lesson.title}</p>
      <h2 id="results-title">{headline}</h2>
      {!meditation && (
        <div className="stars" aria-label={`${result.stars} of 5 stars`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} on={n <= result.stars} delay={n * 120} />
          ))}
        </div>
      )}
      <dl className="result-grid">
        <div>
          <dt>Speed</dt>
          <dd>{Math.round(result.wpm)} wpm</dd>
        </div>
        <div>
          <dt>Accuracy</dt>
          <dd>{(result.acc * 100).toFixed(1)}%</dd>
        </div>
        <div>
          <dt>Time</dt>
          <dd>{Math.round(result.durationMs / 1000)} s</dd>
        </div>
        <div>
          <dt>Qi</dt>
          <dd className="gold">+{result.qi}</dd>
        </div>
      </dl>
      {trib && !result.passed && lesson.pass && (
        <p className="muted">
          Needed {lesson.pass.wpm} wpm at {Math.round(lesson.pass.acc * 100)}% accuracy.
        </p>
      )}
      {!trib && !meditation && result.stars < UNLOCK_STARS && (
        <p className="muted">{UNLOCK_STARS} stars open the next lesson: at least 93% accuracy and a steady pace.</p>
      )}
      {result.missed.length > 0 && (
        <p className="muted">
          Slipped on: <span className="missed">{result.missed.slice(0, 8).map((c) => (c === ' ' ? 'space' : c)).join('  ')}</span>
        </p>
      )}
      <div className="row center">
        <button className="btn ghost" onClick={onClose}>
          Back <kbd>Esc</kbd>
        </button>
        <button className={`btn${canNext ? ' ghost' : ' gold'}`} onClick={onRetry}>
          Retry <kbd>R</kbd>
        </button>
        {canNext && (
          <button className="btn gold" onClick={onNext} autoFocus>
            {trib && result.passed ? (lesson.realm === MAX_REALM ? 'Ascend' : 'Break through') : 'Next'} <kbd>Enter</kbd>
          </button>
        )}
      </div>
    </div>
  )
}
