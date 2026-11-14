import { useState } from 'react'
import { addHabit, archiveHabit, deleteHabit, toggleDone, updateHabit } from '../data/db'
import { QI, weeklyDone, type Habit, type Log } from '../logic/cultivation'
import { useUI } from '../store'
import { HabitEditor, type HabitDraft } from './HabitEditor'

const SUGGESTIONS: HabitDraft[] = [
  { name: 'Meditate 10 minutes', weight: 'minor', schedule: { kind: 'daily' } },
  { name: 'Read 20 pages', weight: 'major', schedule: { kind: 'daily' } },
  { name: 'Train the body', weight: 'major', schedule: { kind: 'weekly', times: 4 } },
  { name: 'Deep study session', weight: 'major', schedule: { kind: 'daily' } },
  { name: 'Asleep before midnight', weight: 'minor', schedule: { kind: 'daily' } },
]

/** Today's habits: check off to earn qi; manage mode edits, archives or deletes. */
export function HabitPanel({ habits, logs, today, multiplier, open, onToggleOpen }: { habits: Habit[]; logs: Log[]; today: string; multiplier: number; open: boolean; onToggleOpen: () => void }) {
  const [editing, setEditing] = useState<Habit | 'new' | null>(null)
  const [manage, setManage] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [gains, setGains] = useState<Record<string, number>>({})
  const bumpPulse = useUI((s) => s.bumpPulse)

  const active = habits.filter((h) => !h.archived).sort((a, b) => (a.schedule.kind === b.schedule.kind ? a.createdAt.localeCompare(b.createdAt) : a.schedule.kind === 'daily' ? -1 : 1))
  const archived = habits.filter((h) => h.archived)
  const doneToday = new Set(logs.filter((l) => l.date === today).map((l) => l.habitId))
  const dailyLeft = active.filter((h) => h.schedule.kind === 'daily' && !doneToday.has(h.id)).length

  const toggle = async (h: Habit) => {
    const done = await toggleDone(h, today)
    if (done) {
      bumpPulse()
      setGains((g) => ({ ...g, [h.id]: Date.now() }))
    }
  }

  const save = async (d: HabitDraft) => {
    if (editing === 'new') await addHabit(d.name, d.weight, d.schedule)
    else if (editing) await updateHabit(editing.id, d)
    setEditing(null)
  }

  return (
    <aside className={`panel${open ? ' open' : ''}`} aria-label="Today's cultivation">
      <button className="panel-handle" onClick={onToggleOpen} aria-expanded={open}>
        <span>Today’s cultivation</span>
        <span className="muted">{active.length === 0 ? 'no habits yet' : dailyLeft === 0 ? 'all daily done' : `${dailyLeft} daily left`}</span>
      </button>

      <div className="panel-body">
        <div className="panel-head">
          <h2>Today’s cultivation</h2>
          {active.length > 0 && (
            <button className="btn ghost small" onClick={() => setManage((m) => !m)} aria-pressed={manage}>
              {manage ? 'Done' : 'Manage'}
            </button>
          )}
        </div>

        {active.length === 0 && editing === null && (
          <div className="empty">
            <p>Every cultivator begins as a mortal. Choose the habits that will carry you upward.</p>
            <div className="suggest">
              {SUGGESTIONS.map((s) => (
                <button key={s.name} className="chip-btn" onClick={() => addHabit(s.name, s.weight, s.schedule)}>
                  + {s.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <ul className="habits">
          {active.map((h) => {
            const done = doneToday.has(h.id)
            const week = h.schedule.kind === 'weekly' ? weeklyDone(h.id, logs, today) : 0
            const capped = h.schedule.kind === 'weekly' && week >= h.schedule.times && !done
            return (
              <li key={h.id} className={`habit${done ? ' done' : ''}`}>
                {editing !== null && editing !== 'new' && editing.id === h.id ? (
                  <HabitEditor initial={h} onSave={save} onCancel={() => setEditing(null)} />
                ) : (
                  <>
                    <button className="check" role="checkbox" aria-checked={done} onClick={() => toggle(h)} aria-label={`${done ? 'Undo' : 'Complete'} ${h.name}`}>
                      <svg viewBox="0 0 24 24" aria-hidden>
                        <path d="M5 12.5l4.2 4.2L19 7" />
                      </svg>
                    </button>
                    <div className="habit-text">
                      <span className="habit-name">{h.name}</span>
                      <span className="habit-meta">
                        <span className={`badge ${h.weight}`}>{h.weight === 'major' ? 'Major' : 'Minor'} {QI[h.weight]}</span>
                        {h.schedule.kind === 'weekly' ? `${week}/${h.schedule.times} this week${capped ? ' · target met' : ''}` : 'Daily'}
                      </span>
                    </div>
                    {gains[h.id] && done && (
                      <span key={gains[h.id]} className="gain" aria-hidden>
                        +{Math.round(QI[h.weight] * multiplier)} qi
                      </span>
                    )}
                    {manage && (
                      <div className="row-actions">
                        <button className="btn ghost small" onClick={() => setEditing(h)}>
                          Edit
                        </button>
                        <button className="btn ghost small" onClick={() => archiveHabit(h.id)} title="Hide it; earned qi stays">
                          Archive
                        </button>
                        {confirmDelete === h.id ? (
                          <button className="btn danger small" onClick={() => deleteHabit(h.id)}>
                            Delete + its qi
                          </button>
                        ) : (
                          <button className="btn ghost small" onClick={() => setConfirmDelete(h.id)}>
                            Delete
                          </button>
                        )}
                      </div>
                    )}
                  </>
                )}
              </li>
            )
          })}
        </ul>

        {editing === 'new' ? (
          <HabitEditor onSave={save} onCancel={() => setEditing(null)} />
        ) : (
          <button className="btn add" onClick={() => setEditing('new')}>
            + New habit
          </button>
        )}

        {manage && archived.length > 0 && (
          <details className="archived">
            <summary>Archived ({archived.length})</summary>
            <ul>
              {archived.map((h) => (
                <li key={h.id}>
                  <span>{h.name}</span>
                  <button className="btn ghost small" onClick={() => archiveHabit(h.id, false)}>
                    Restore
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </aside>
  )
}
