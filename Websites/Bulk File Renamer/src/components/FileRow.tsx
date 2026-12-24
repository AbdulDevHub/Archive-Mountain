import { memo, useState, type DragEvent, type MouseEvent } from "react"
import { splitName, splitPlanned } from "../naming.ts"
import type { Item } from "../types.ts"
import { ArrowIcon, CloseIcon, DownIcon, PencilIcon, UpIcon } from "./icons.tsx"
import Thumb from "./Thumb.tsx"

export interface RowActions {
  tick: (id: string, range: boolean) => void
  type: (id: string, name: string) => void
  move: (id: string, by: -1 | 1) => void
  place: (id: string, position: number) => void
  remove: (id: string) => void
  dragStart: (id: string, e: DragEvent) => void
  dragOver: (id: string, e: DragEvent) => void
}

interface Props {
  item: Item
  position: number
  isLast: boolean
  isTicked: boolean
  isMoving: boolean
  drop: "before" | "after" | null
  planned: string
  problem?: string
  actions: RowActions
}

const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" })

const FileRow = memo(({ item, position, isLast, isTicked, isMoving, drop, planned, problem, actions }: Props) => {
  const [isTyping, setIsTyping] = useState(false)
  /** After Enter or Escape the keyboard stays on this row */
  const [keepsFocus, setKeepsFocus] = useState(false)
  const [base, ending] = splitPlanned(planned, item.savedName)
  const isChanged = planned !== item.savedName

  const onClick = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest("button, input, label")) return
    actions.tick(item.id, e.shiftKey)
  }

  return (
    <li
      className={`row ${isTicked ? "is-ticked" : ""} ${isMoving ? "is-moving" : ""} ${drop ? `drop-${drop}` : ""}`}
      data-id={item.id}
      draggable={!isTyping}
      onClick={onClick}
      onDragStart={(e) => actions.dragStart(item.id, e)}
      onDragOver={(e) => actions.dragOver(item.id, e)}
    >
      <label className="row__tick">
        <input type="checkbox" checked={isTicked} aria-label={`Include ${item.savedName}`} onClick={(e) => actions.tick(item.id, e.shiftKey)} onChange={() => {}} />
      </label>
      <input
        className="row__number"
        key={position}
        defaultValue={position}
        inputMode="numeric"
        aria-label={`Position of ${item.savedName}`}
        title="Type a number to move it there"
        onFocus={(e) => e.target.select()}
        onBlur={(e) => {
          const wanted = Number.parseInt(e.target.value)
          if (wanted > 0 && wanted !== position) actions.place(item.id, wanted)
          else e.target.value = String(position)
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.value = String(position)
          if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur()
        }}
      />
      <Thumb id={item.id} file={item.file} ending={splitName(item.savedName)[1]} />
      <span className="row__old">
        <span className="row__name">{item.savedName}</span>
        <span className="row__date">{date.format(item.file.lastModified)}</span>
      </span>
      <ArrowIcon />
      <span className="row__new">
        {isTyping ? (
          <input
            className="field"
            autoFocus
            defaultValue={base}
            aria-label={`New name for ${item.savedName}`}
            onFocus={(e) => e.target.select()}
            onBlur={(e) => {
              setIsTyping(false)
              const typed = e.target.value.trim()
              if (typed !== base) actions.type(item.id, typed && typed + ending)
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") e.currentTarget.value = base
              if (e.key !== "Enter" && e.key !== "Escape") return
              // Otherwise the same key press would open the name again
              e.preventDefault()
              setKeepsFocus(true)
              e.currentTarget.blur()
            }}
          />
        ) : (
          <button type="button" autoFocus={keepsFocus} className={`tape ${isChanged && isTicked ? "is-changed" : ""} ${problem ? "is-wrong" : ""}`} onClick={() => { setKeepsFocus(false); setIsTyping(true) }} title="Type a name for this file only">
            <span>{isChanged ? planned : "Same Name"}</span>
            <PencilIcon />
          </button>
        )}
        {isChanged && !isTicked && <span className="row__waiting">Not ticked, so it keeps its old name</span>}
        {problem && <span className="row__problem">{problem}</span>}
      </span>
      <span className="row__moves">
        <button type="button" className="icon" aria-label={`Move ${item.savedName} up`} title="Move up" disabled={position === 1} onClick={() => actions.move(item.id, -1)}>
          <UpIcon />
        </button>
        <button type="button" className="icon" aria-label={`Move ${item.savedName} down`} title="Move down" disabled={isLast} onClick={() => actions.move(item.id, 1)}>
          <DownIcon />
        </button>
        <button type="button" className="icon" aria-label={`Take ${item.savedName} off the list`} title="Take off the list (the file stays where it is)" onClick={() => actions.remove(item.id)}>
          <CloseIcon />
        </button>
      </span>
    </li>
  )
})

export default FileRow
