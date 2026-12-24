import { hasNotAllowed } from "../naming.ts"
import type { Rule, RuleKind } from "../types.ts"

const KINDS: [RuleKind, string][] = [
  ["new", "New Name"],
  ["add", "Add Text"],
  ["replace", "Replace"],
  ["case", "Capitals"],
]
const NUMBERS: [Rule["numbers"], string][] = [
  ["brackets", "Name (1)"],
  ["space", "Name 1"],
  ["dash", "Name - 1"],
  ["underscore", "Name_1"],
]
const CASINGS: [Rule["casing"], string][] = [
  ["title", "Every Word"],
  ["lower", "all small"],
  ["upper", "ALL CAPITALS"],
]

export default function RulePanel({ rule, onChange, tickedCount }: { rule: Rule; onChange: (changes: Partial<Rule>) => void; tickedCount: number }) {
  const text = (key: "base" | "before" | "after" | "find" | "swap", label: string, example = "") => (
    <label className="labelled">
      {label}
      <input className="field" value={rule[key]} placeholder={example} spellCheck={false} autoComplete="off" onChange={(e) => onChange({ [key]: e.target.value })} />
    </label>
  )

  return (
    <>
      <div className="choices" role="radiogroup" aria-label="How to rename">
        {KINDS.map(([kind, label]) => (
          <label key={kind}>
            <input type="radio" name="kind" checked={rule.kind === kind} onChange={() => onChange({ kind })} />
            <span>{label}</span>
          </label>
        ))}
      </div>

      {rule.kind === "new" && (
        <>
          {text("base", "Name for all of them", "Beach Trip")}
          {tickedCount !== 1 && (
            <div className="trio">
              <label className="labelled">
                Numbers
                <select className="field" value={rule.numbers} onChange={(e) => onChange({ numbers: e.target.value as Rule["numbers"] })}>
                  {NUMBERS.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="labelled">
                Digits
                <select className="field" value={rule.digits} onChange={(e) => onChange({ digits: Number(e.target.value) as Rule["digits"] })}>
                  <option value={1}>1</option>
                  <option value={2}>01</option>
                  <option value={3}>001</option>
                </select>
              </label>
              <label className="labelled">
                Start at
                <input className="field" type="number" min={0} max={99999} value={rule.start} onFocus={(e) => e.target.select()} onChange={(e) => onChange({ start: Math.min(99999, Math.max(0, Math.floor(Number(e.target.value) || 0))) })} />
              </label>
            </div>
          )}
        </>
      )}
      {rule.kind === "add" && (
        <>
          {text("before", "Before the name", "Food - ")}
          {text("after", "After the name", " (edited)")}
        </>
      )}
      {rule.kind === "replace" && (
        <>
          {text("find", "Find", "IMG_")}
          {text("swap", "Replace with", "Leave empty to remove it")}
        </>
      )}
      {rule.kind === "case" && (
        <div className="choices choices--three" role="radiogroup" aria-label="Capital letters">
          {CASINGS.map(([casing, label]) => (
            <label key={casing}>
              <input type="radio" name="casing" checked={rule.casing === casing} onChange={() => onChange({ casing })} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      )}
      {hasNotAllowed(rule) && <p className="hint">Names can't contain {'< > : " / \\ | ? *'}, so those are left out.</p>}
    </>
  )
}
