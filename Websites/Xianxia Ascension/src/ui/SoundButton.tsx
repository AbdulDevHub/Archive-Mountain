import { sound } from '../audio/engine'
import { useSoundPrefs } from '../audio/SoundDirector'

/** Quick mute toggle beside the settings button. */
export function SoundButton() {
  const prefs = useSoundPrefs()
  const on = prefs.enabled
  return (
    <button className="icon-btn sound-btn" onClick={() => sound.setPrefs({ enabled: !on })} aria-label={on ? 'Mute sound' : 'Turn sound on'} aria-pressed={!on} title={on ? 'Mute' : 'Sound on'}>
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
        {on ? (
          <>
            <path d="M15.5 9a4 4 0 0 1 0 6" />
            <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
          </>
        ) : (
          <path d="M16 9.5l5 5M21 9.5l-5 5" />
        )}
      </svg>
    </button>
  )
}

/** Sound section for the Settings dialog: on/off and volume. */
export function SoundSettings() {
  const prefs = useSoundPrefs()
  return (
    <section>
      <h3>Sound</h3>
      <p className="muted">Ambience for each realm and soft effects for typing. No music.</p>
      <div className="row sound-row">
        <div className="seg" role="radiogroup" aria-label="Sound">
          {([true, false] as const).map((v) => (
            <button key={String(v)} role="radio" aria-checked={prefs.enabled === v} className={prefs.enabled === v ? 'on' : ''} onClick={() => sound.setPrefs({ enabled: v })}>
              {v ? 'On' : 'Off'}
            </button>
          ))}
        </div>
        <label className="volume">
          <span>Volume</span>
          <input type="range" min={0} max={1} step={0.05} value={prefs.volume} disabled={!prefs.enabled} onChange={(e) => sound.setPrefs({ volume: Number(e.target.value) })} />
        </label>
      </div>
    </section>
  )
}
