import { REALMS } from '../logic/curriculum'
import type { Progress } from '../logic/progress'

const fmt = (n: number) => n.toLocaleString('en-US')

/** Realm title, lesson mastery bar, Tribulation state and totals. */
export function Hud({ progress, viewRealm, onRelive }: { progress: Progress; viewRealm: number; onRelive: () => void }) {
  const realm = REALMS[viewRealm]
  const atCurrent = viewRealm === progress.realm
  const m = progress.mastered(viewRealm)
  const trib = progress.trib(viewRealm)
  return (
    <header className="hud">
      <p className="hud-eyebrow">
        {progress.ascended && atCurrent ? 'Ascended' : atCurrent ? 'Your realm' : viewRealm < progress.realm ? 'A realm you have passed' : 'Sealed realm'} · {viewRealm + 1} / {REALMS.length}
      </p>
      <h1 className="hud-title">
        {realm.name} <span className="zh">{realm.zh}</span>
      </h1>
      <p className="hud-blurb">{realm.blurb}</p>

      <div className="qi" role="group" aria-label="Realm progress">
        <div className="qi-row">
          <span className="qi-label">{realm.keys} · lessons mastered</span>
          <span className="qi-num">
            {m.done} / {m.total}
          </span>
        </div>
        <div className="qi-bar" role="progressbar" aria-valuemin={0} aria-valuemax={m.total} aria-valuenow={m.done}>
          <div className="qi-fill" style={{ width: `${(m.done / m.total) * 100}%` }} />
        </div>
        <div className="qi-chips">
          <span className={`chip${trib === 'ready' ? ' chip-gold' : ''}`}>Tribulation {trib === 'passed' ? 'passed' : trib === 'ready' ? 'awaits' : 'sealed'}</span>
          <span className="chip">{fmt(progress.qi)} qi</span>
          <span className="chip">
            Streak {progress.streak} day{progress.streak === 1 ? '' : 's'} · ×{progress.multiplier.toFixed(2)}
          </span>
          {progress.bestWpm > 0 && <span className="chip">Best {progress.bestWpm} wpm</span>}
          {progress.todayQi > 0 && <span className="chip chip-gold">+{progress.todayQi} today</span>}
          {progress.ascended && (
            <button className="chip chip-gold chip-btn" onClick={onRelive} title="Watch the ascension again">
              Ascended · relive
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
