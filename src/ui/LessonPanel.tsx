import { isUnlocked, lessonsInRealm, REALMS, UNLOCK_STARS, type Lesson, type Records } from '../logic/curriculum'
import type { Progress } from '../logic/progress'

const touchOnly = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches && !window.matchMedia?.('(any-pointer: fine)').matches

function Stars({ n }: { n: number }) {
  return (
    <span className="mini-stars" aria-label={`${n} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= n ? 'on' : ''}>
          ★
        </span>
      ))}
    </span>
  )
}

/** The viewed realm's lessons, stars and Tribulation, plus Meditation and the meridian map. */
export function LessonPanel({ realm, records, progress, open, onToggleOpen, onStart, onMeditate, onMap }: { realm: number; records: Records; progress: Progress; open: boolean; onToggleOpen: () => void; onStart: (l: Lesson) => void; onMeditate: () => void; onMap: () => void }) {
  const def = REALMS[realm]
  const lessons = lessonsInRealm(realm)
  const locked = realm > progress.realm
  const m = progress.mastered(realm)
  const trib = progress.trib(realm)

  return (
    <aside className={`panel${open ? ' open' : ''}`} aria-label="Lessons">
      <button className="panel-handle" onClick={onToggleOpen} aria-expanded={open}>
        <span>{def.keys}</span>
        <span className="muted">
          {m.done}/{m.total} mastered
        </span>
      </button>
      <div className="panel-body">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Realm {realm + 1} lessons</p>
            <h2>{def.keys}</h2>
          </div>
        </div>

        {touchOnly && <p className="notice">Typing needs a physical keyboard. Connect one to practise; your realms and stats are still here.</p>}
        {locked && <p className="notice">This realm is sealed in cloud. Pass the Tribulation of {REALMS[realm - 1].name} to enter.</p>}

        <ol className="lessons">
          {lessons.map((l) => {
            const rec = records.get(l.id)
            const open = !locked && isUnlocked(l, records, progress.realm)
            const isTrib = l.kind === 'tribulation'
            const ready = isTrib ? trib === 'ready' || trib === 'passed' : open
            const done = isTrib ? rec?.passed : (rec?.bestStars ?? 0) >= UNLOCK_STARS
            return (
              <li key={l.id}>
                <button className={`lesson${done ? ' done' : ''}${isTrib ? ' trib' : ''}`} disabled={!ready} onClick={() => onStart(l)}>
                  <span className="lesson-num">{isTrib ? '雷' : l.index + 1}</span>
                  <span className="lesson-text">
                    <span className="lesson-title">{l.title}</span>
                    <span className="lesson-meta">
                      {isTrib
                        ? trib === 'passed'
                          ? `Passed · best ${Math.round(rec?.bestWpm ?? 0)} wpm`
                          : `${l.pass!.wpm} wpm · ${Math.round(l.pass!.acc * 100)}% accuracy${trib === 'locked' ? ' · master all lessons first' : ''}`
                        : l.newKeys
                          ? `New keys: ${[...l.newKeys].join(' ')}`
                          : l.kind === 'lore'
                            ? 'Passage'
                            : 'Words'}
                    </span>
                  </span>
                  {isTrib ? null : ready ? <Stars n={rec?.bestStars ?? 0} /> : <span className="lock" aria-label="Locked">🔒</span>}
                </button>
              </li>
            )
          })}
        </ol>

        <div className="panel-tools">
          <button className="btn" onClick={onMeditate} title="Practice built from your weakest keys">
            Meditate
          </button>
          <button className="btn ghost" onClick={onMap}>
            Meridian map
          </button>
        </div>
      </div>
    </aside>
  )
}
