import { MAX_REALM, REALMS, type CultivationState } from '../logic/cultivation'

const fmt = (n: number) => n.toLocaleString('en-US')

/** Realm title, qi bar to the next breakthrough, streak and dispersal warning. */
export function Hud({ state, viewRealm }: { state: CultivationState; viewRealm: number }) {
  const realm = REALMS[viewRealm]
  const atCurrent = viewRealm === state.realm
  const next = REALMS[state.realm + 1]
  return (
    <header className="hud">
      <p className="hud-eyebrow">
        {atCurrent ? 'Your realm' : viewRealm < state.realm ? 'A realm you have passed' : 'Locked realm'} · {viewRealm + 1} / {REALMS.length}
      </p>
      <h1 className="hud-title">
        {realm.name} <span className="zh">{realm.zh}</span>
      </h1>
      <p className="hud-blurb">{realm.blurb}</p>

      <div className="qi" role="group" aria-label="Qi progress">
        <div className="qi-row">
          <span className="qi-label">
            {state.realm === MAX_REALM ? 'Summit reached' : `Qi to ${next.name}`}
          </span>
          <span className="qi-num">
            {state.realm === MAX_REALM ? fmt(state.qi) : `${fmt(Math.max(0, state.realmQi))} / ${fmt(state.realmSpan)}`}
          </span>
        </div>
        <div className="qi-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(state.progress * 100)}>
          <div className="qi-fill" style={{ width: `${state.progress * 100}%` }} />
        </div>
        <div className="qi-chips">
          <span className="chip">Total {fmt(state.qi)} qi</span>
          <span className="chip">
            Streak {state.streak} day{state.streak === 1 ? '' : 's'} · ×{state.multiplier.toFixed(2)}
          </span>
          {state.todayQi > 0 && <span className="chip chip-gold">+{state.todayQi} today</span>}
        </div>
        {state.missedRun >= 2 && (
          <p className="warn" role="status">
            Your qi is dispersing: {state.missedRun} days without cultivation. Complete any habit to steady it.
          </p>
        )}
      </div>
    </header>
  )
}
