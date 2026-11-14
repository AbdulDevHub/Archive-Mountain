import { useState } from 'react'
import { QI, type Habit, type Schedule, type Weight } from '../logic/cultivation'

export interface HabitDraft {
  name: string
  weight: Weight
  schedule: Schedule
}

/** Inline form to create or edit a habit. */
export function HabitEditor({ initial, onSave, onCancel }: { initial?: Habit; onSave: (d: HabitDraft) => void; onCancel: () => void }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [weight, setWeight] = useState<Weight>(initial?.weight ?? 'minor')
  const [weekly, setWeekly] = useState(initial?.schedule.kind === 'weekly')
  const [times, setTimes] = useState(initial?.schedule.kind === 'weekly' ? initial.schedule.times : 3)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onSave({ name: name.trim(), weight, schedule: weekly ? { kind: 'weekly', times } : { kind: 'daily' } })
  }

  return (
    <form className="editor" onSubmit={submit}>
      <label className="field">
        <span>Habit</span>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Read 20 pages" maxLength={60} />
      </label>
      <div className="field">
        <span>Weight</span>
        <div className="seg" role="radiogroup" aria-label="Weight">
          {(['minor', 'major'] as const).map((w) => (
            <button type="button" key={w} role="radio" aria-checked={weight === w} className={weight === w ? 'on' : ''} onClick={() => setWeight(w)}>
              {w === 'minor' ? 'Minor' : 'Major'} · {QI[w]} qi
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span>Schedule</span>
        <div className="seg" role="radiogroup" aria-label="Schedule">
          <button type="button" role="radio" aria-checked={!weekly} className={!weekly ? 'on' : ''} onClick={() => setWeekly(false)}>
            Daily
          </button>
          <button type="button" role="radio" aria-checked={weekly} className={weekly ? 'on' : ''} onClick={() => setWeekly(true)}>
            Weekly
          </button>
        </div>
        {weekly && (
          <label className="times">
            <input type="number" min={1} max={6} value={times} onChange={(e) => setTimes(Math.min(6, Math.max(1, Number(e.target.value) || 1)))} />
            times a week
          </label>
        )}
      </div>
      <div className="editor-actions">
        <button type="button" className="btn ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn gold" disabled={!name.trim()}>
          {initial ? 'Save' : 'Add habit'}
        </button>
      </div>
    </form>
  )
}
