import { useRef, useState } from 'react'
import { exportBackup, importBackup, parseBackup, type Backup } from '../data/db'
import { toKey } from '../logic/dates'
import { useUI } from '../store'
import { SoundSettings } from './SoundButton'

/** Backup / restore, sound and quality. */
export function Settings({ onClose }: { onClose: () => void }) {
  const file = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Backup | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const quality = useUI((s) => s.quality)
  const setQuality = useUI((s) => s.setQuality)

  const download = async () => {
    const data = await exportBackup()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `ascension-backup-${toKey()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    setMessage(`Saved ${data.lessons.length} lesson records and ${data.sessions.length} sessions.`)
  }

  const pick = async (f: File | undefined) => {
    if (!f) return
    try {
      setPending(parseBackup(await f.text()))
      setMessage(null)
    } catch (e) {
      setMessage((e as Error).message)
    }
  }

  const restore = async () => {
    if (!pending) return
    await importBackup(pending)
    // Reload so the world re-reads the restored seenRealm and starts clean.
    window.location.reload()
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
        <h2 id="settings-title">Settings</h2>

        <section>
          <h3>Backup</h3>
          <p className="muted">Your cultivation lives only in this browser. Save a backup file now and then, and restore it on another device.</p>
          <div className="row">
            <button className="btn gold" onClick={download} autoFocus>
              Save backup
            </button>
            <button className="btn ghost" onClick={() => file.current?.click()}>
              Restore from file…
            </button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => pick(e.target.files?.[0])} />
          </div>
          {pending && (
            <div className="confirm">
              <p>
                Replace everything here with {pending.lessons.length} lesson records and {pending.sessions.length} sessions from {pending.exportedAt.slice(0, 10)}?
              </p>
              <div className="row">
                <button className="btn danger" onClick={restore}>
                  Replace my data
                </button>
                <button className="btn ghost" onClick={() => setPending(null)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
          {message && (
            <p className="note" role="status">
              {message}
            </p>
          )}
        </section>

        <SoundSettings />

        <section>
          <h3>Graphics</h3>
          <div className="seg" role="radiogroup" aria-label="Graphics quality">
            {(['high', 'low'] as const).map((q) => (
              <button key={q} role="radio" aria-checked={quality === q} className={quality === q ? 'on' : ''} onClick={() => setQuality(q)}>
                {q === 'high' ? 'High' : 'Battery saver'}
              </button>
            ))}
          </div>
        </section>

        <div className="row end">
          <button className="btn ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
