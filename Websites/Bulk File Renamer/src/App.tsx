import JSZip from "jszip"
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type DragEvent } from "react"
import FileRow, { type RowActions } from "./components/FileRow.tsx"
import { FilesIcon, FolderIcon, UndoIcon } from "./components/icons.tsx"
import RulePanel from "./components/RulePanel.tsx"
import { forgetThumbs } from "./components/thumbs.ts"
import { clearedRule, EMPTY_RULE, findProblems, isActive, moveTo, planNames, sortItems } from "./naming.ts"
import { canOpenFolders, findMissing, pickFolder, readFolder, renameAll, RenameError, type MovableHandle } from "./renameInPlace.ts"
import type { Item, Rule, SortBy } from "./types.ts"
import "./App.css"

/** Windows marks a ZIP from the internet, then gives every file it extracts from it today's date */
const marksDownloads = /Windows/.test(navigator.userAgent) && !["localhost", "127.0.0.1"].includes(location.hostname)
const files = (n: number) => `${n.toLocaleString()} ${n === 1 ? "File" : "Files"}`

interface Move {
  id: string
  from: string
  to: string
}

/** Everything Undo can bring back without touching a file */
interface List {
  items: Item[]
  ticked: Set<string>
  sort: { by: SortBy; down: boolean }
}

/** A list as it was, and which files the next step ticked by itself */
interface Step {
  list: List
  autoTicked: string[]
}

const EMPTY_LIST: List = { items: [], ticked: new Set(), sort: { by: "name", down: false } }
let lastId = 0

/** The files that move together: every ticked one, unless that is the whole list or this one isn't ticked */
const group = ({ items, ticked }: List, id: string) => (ticked.has(id) && ticked.size < items.length ? ticked : new Set([id]))

export default function App() {
  const [{ list, past }, setDoc] = useState<{ list: List; past: Step[] }>({ list: EMPTY_LIST, past: [] })
  const [folder, setFolder] = useState<FileSystemDirectoryHandle | null>(null)
  /** Every name in the opened folder, also of files taken off the list */
  const [folderNames, setFolderNames] = useState<string[]>([])
  /** How to take back the last rename of real files. Kept until it has worked, whatever messages come and go. */
  const [lastRename, setLastRename] = useState<{ folder: FileSystemDirectoryHandle; moves: Move[] } | null>(null)
  const [rule, setRule] = useState<Rule>(EMPTY_RULE)
  const [view, setView] = useState<"list" | "pictures">("list")
  const [freshDates, setFreshDates] = useState(false)
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [isOpening, setIsOpening] = useState(false)
  const isBusy = isWorking || isOpening
  /** An emptied list still has steps to take back, so only a clean slate shows the start page */
  const isStart = list.items.length === 0 && past.length === 0 && !lastRename
  const [drag, setDrag] = useState<{ id: string; over: { id: string; side: "before" | "after" } | null } | null>(null)
  const [isDropping, setIsDropping] = useState(false)

  const fileInput = useRef<HTMLInputElement>(null)
  const folderInput = useRef<HTMLInputElement>(null)
  const rows = useRef<HTMLOListElement>(null)
  const lastTicked = useRef<string | null>(null)

  const { items, ticked, sort } = list
  // With thousands of files the list may trail the typing a little; nothing can be saved until it has caught up
  const shownRule = useDeferredValue(rule)
  const isCatchingUp = shownRule !== rule
  const plan = useMemo(() => planNames(items, ticked, shownRule), [items, ticked, shownRule])
  const others = useMemo(() => {
    const listed = new Set(items.map((item) => item.savedName))
    return folderNames.filter((name) => !listed.has(name))
  }, [items, folderNames])
  const problems = useMemo(() => findProblems(items, ticked, plan, others), [items, ticked, plan, others])
  const waiting = useMemo(() => items.filter((item) => !ticked.has(item.id) && plan.get(item.id) !== item.savedName), [items, ticked, plan])
  const changed = useMemo(() => items.filter((item) => ticked.has(item.id) && plan.get(item.id) !== item.savedName), [items, ticked, plan])
  const canKeep = items.some((item) => plan.get(item.id) !== item.name)

  /** Changes the list and remembers how it was */
  const change = useCallback((next: (list: List) => List) => setDoc(({ list, past }) => {
      const now = next(list)
      return { list: now, past: [...past.slice(-49), { list, autoTicked: [...now.ticked].filter((id) => !list.ticked.has(id)) }] }
    }), [])
  /** Changes the list and forgets the steps before it */
  const reset = useCallback((next: (list: List) => List) => setDoc(({ list }) => ({ list: next(list), past: [] })), [])
  /** Ticking isn't worth an undo step */
  const tick = useCallback((next: (list: List) => Set<string>) => setDoc((old) => ({ ...old, list: { ...old.list, ticked: next(old.list) } })), [])
  /** Takes back the last step but leaves the ticks as they are now, so nothing gets renamed that was unticked since */
  const undo = useCallback(() => setDoc(({ list, past }) => {
    const step = past.at(-1)
    if (!step) return { list, past }
    const listed = new Set(list.items.map((item) => item.id))
    const ticked = new Set(step.list.items.map((item) => item.id).filter((id) => (listed.has(id) ? list.ticked.has(id) && !step.autoTicked.includes(id) : step.list.ticked.has(id))))
    return { list: { ...step.list, ticked }, past: past.slice(0, -1) }
  }), [])

  // Closing the tab halfway through would leave some files renamed and others not
  useEffect(() => {
    if (!isWorking) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [isWorking])

  // ---------- Bringing files in ----------

  const show = (added: { file: File; handle?: MovableHandle }[], opened: FileSystemDirectoryHandle | null, names: string[] = []) => {
    const fresh = added.map(({ file, handle }): Item => ({ id: `file-${++lastId}`, file, handle, savedName: file.name, name: file.name }))
    // Files from an opened folder never mix with loose ones: only the first kind can be renamed in place
    const adds = !opened && !folder
    reset((old) => {
      const all = adds ? [...old.items, ...fresh] : fresh
      const by = adds ? old.sort : EMPTY_LIST.sort
      return {
        items: by.by === "custom" ? all : sortItems(all, by.by, by.down),
        ticked: new Set([...(adds ? old.ticked : []), ...fresh.map((item) => item.id)]),
        sort: by,
      }
    })
    if (!adds) forgetThumbs(items.map((item) => item.id))
    if (!adds) setRule(clearedRule)
    setFolder(opened)
    setFolderNames(names)
    setLastRename(null)
  }

  const openFolder = async (choose: () => Promise<FileSystemDirectoryHandle>) => {
    setIsOpening(true)
    try {
      const { folder: opened, found, subfolders, names } = await readFolder(await choose())
      if (found.length === 0) {
        setNotice({ text: "That folder has no files in it.", isError: true })
        return
      }
      show(found, opened, names)
      setNotice(subfolders ? { text: `The ${subfolders === 1 ? "folder" : `${subfolders} folders`} inside "${opened.name}" will be left alone.` } : null)
    } catch (error) {
      if ((error as Error).name !== "AbortError") setNotice({ text: `The folder didn't open: ${(error as Error).message}`, isError: true })
    } finally {
      setIsOpening(false)
    }
  }

  const addFiles = (chosen: File[]) => {
    if (chosen.length === 0) return
    show(chosen.map((file) => ({ file })), null)
    setNotice(null)
  }

  const onPageDrop = async (e: DragEvent) => {
    if (!e.dataTransfer.types.includes("Files")) return
    e.preventDefault()
    setIsDropping(false)
    if (isBusy) return
    // Everything has to be read from the event before the first wait
    const dropped = [...e.dataTransfer.items].filter((entry) => entry.kind === "file")
    const loose = dropped.filter((entry) => !entry.webkitGetAsEntry()?.isDirectory).flatMap((entry) => entry.getAsFile() ?? [])
    const folders = dropped.filter((entry) => entry.webkitGetAsEntry()?.isDirectory)
    if (folders.length === 0) return addFiles(loose)
    if (folders.length > 1 || loose.length > 0 || !canOpenFolders) {
      setNotice({ text: canOpenFolders ? "Drop one folder at a time, or only files." : "This browser can't open a dropped folder. Use Choose A Folder.", isError: true })
      return
    }
    const handle = (folders[0] as unknown as { getAsFileSystemHandle: () => Promise<FileSystemDirectoryHandle> }).getAsFileSystemHandle()
    await openFolder(async () => {
      const dir = (await handle) as FileSystemDirectoryHandle & { requestPermission: (o: { mode: "readwrite" }) => Promise<PermissionState> }
      if ((await dir.requestPermission({ mode: "readwrite" })) !== "granted") throw new Error("Chrome needs your permission to change files in it.")
      return dir
    })
  }

  // ---------- Changing the list ----------

  const actions = useMemo<RowActions>(
    () => ({
      tick: (id, range) => {
        const from = lastTicked.current
        lastTicked.current = id
        tick((old) => {
          const next = new Set(old.ticked)
          const start = old.items.findIndex((item) => item.id === from)
          const end = old.items.findIndex((item) => item.id === id)
          if (range && start >= 0) for (const item of old.items.slice(Math.min(start, end), Math.max(start, end) + 1)) next.add(item.id)
          else if (!next.delete(id)) next.add(id)
          return next
        })
      },
      type: (id, name) =>
        change((old) => ({
          ...old,
          items: old.items.map((item) => (item.id === id ? { ...item, typed: name || undefined } : item)),
          ticked: new Set(old.ticked).add(id),
        })),
      move: (id, by) =>
        change((old) => ({
          ...old,
          items: moveTo(old.items, new Set([id]), old.items.findIndex((item) => item.id === id) + by),
          sort: { by: "custom", down: false },
        })),
      place: (id, position) =>
        change((old) => ({ ...old, items: moveTo(old.items, group(old, id), position - 1), sort: { by: "custom", down: false } })),
      remove: (id) =>
        change((old) => {
          const next = new Set(old.ticked)
          next.delete(id)
          return { ...old, items: old.items.filter((item) => item.id !== id), ticked: next }
        }),
      dragStart: (id, e) => {
        e.dataTransfer.effectAllowed = "move"
        e.dataTransfer.setData("text/plain", "")
        setDrag({ id, over: null })
      },
      dragOver: (id, e) => {
        if (e.dataTransfer.types.includes("Files")) return
        e.preventDefault()
        const box = e.currentTarget.getBoundingClientRect()
        const across = e.currentTarget.closest(".rows--pictures")
        const side = (across ? e.clientX < box.left + box.width / 2 : e.clientY < box.top + box.height / 2) ? "before" : "after"
        setDrag((old) => (!old || (old.over?.id === id && old.over.side === side) ? old : { ...old, over: { id, side } }))
      },
    }),
    [change, tick],
  )
  const moving = useMemo(() => (drag ? group(list, drag.id) : new Set<string>()), [list, drag])

  const onRowsDrop = (e: DragEvent) => {
    if (!drag) return
    e.preventDefault()
    const { id, over } = drag
    setDrag(null)
    if (!over || moving.has(over.id)) return
    change((old) => {
      const ids = group(old, id)
      const rest = old.items.filter((item) => !ids.has(item.id))
      const at = rest.findIndex((item) => item.id === over.id) + (over.side === "after" ? 1 : 0)
      return { ...old, items: moveTo(old.items, ids, at), sort: { by: "custom", down: false } }
    })
  }

  const sortBy = (by: "name" | "date") =>
    change((old) => {
      const down = old.sort.by === by ? !old.sort.down : by === "date"
      return { ...old, items: sortItems(old.items, by, down), sort: { by, down } }
    })

  const tickAll = useCallback((on: boolean) => tick((old) => new Set(on ? old.items.map((item) => item.id) : [])), [tick])

  /** Settles the names shown now, so another rule can be used on top or on other files */
  const keepNames = () => {
    change((old) => ({ ...old, items: old.items.map((item) => ({ ...item, name: plan.get(item.id)!, typed: undefined })) }))
    setRule(clearedRule)
  }

  const startOver = () => {
    forgetThumbs(items.map((item) => item.id))
    reset(() => EMPTY_LIST)
    setFolder(null)
    setFolderNames([])
    setLastRename(null)
    setNotice(null)
    setRule(clearedRule)
  }

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const inText = (e.target as HTMLElement).matches?.("input:not([type=checkbox]):not([type=radio]), select, textarea")
      if (isBusy || inText || isStart || !(e.ctrlKey || e.metaKey)) return
      if (e.key.toLowerCase() === "a") tickAll(true)
      else if (e.key.toLowerCase() === "z" && !e.shiftKey) undo()
      else return
      e.preventDefault()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [isBusy, isStart, tickAll, undo])

  /** Arrow keys walk the list, with Shift they tick along the way, and Space ticks as usual */
  useEffect(() => {
    const onArrow = (e: globalThis.KeyboardEvent) => {
      const from = e.target as HTMLElement
      const boxes = [...(rows.current?.querySelectorAll<HTMLInputElement>(".row__tick input") ?? [])]
      const now = boxes.indexOf(from as HTMLInputElement)
      if (isBusy || boxes.length === 0 || e.altKey || e.ctrlKey || e.metaKey || (now < 0 && from !== document.body)) return
      const across = view === "pictures" ? getComputedStyle(rows.current!).gridTemplateColumns.split(" ").length : 1
      const step = { ArrowDown: across, ArrowUp: -across, ArrowRight: 1, ArrowLeft: -1, Home: -boxes.length, End: boxes.length }[e.key]
      if (step === undefined) return
      e.preventDefault()
      const next = now < 0 ? 0 : Math.max(0, Math.min(boxes.length - 1, now + step))
      boxes[next].focus()
      if (!e.shiftKey || now < 0) return
      const ids = items.slice(Math.min(now, next), Math.max(now, next) + 1).map((item) => item.id)
      tick((old) => new Set([...old.ticked, ...ids]))
    }
    window.addEventListener("keydown", onArrow)
    return () => window.removeEventListener("keydown", onArrow)
  }, [isBusy, items, tick, view])

  // ---------- Saving ----------

  /** Renames real files. On success the new names become the current ones. */
  const renameFiles = async (folder: FileSystemDirectoryHandle, wanted: Move[], isUndo = false) => {
    let moves = wanted
    let gone: Move[] = []
    if (isBusy || moves.length === 0) return
    setIsWorking(true)
    setNotice(null)
    let failure: unknown = null
    try {
      // A file deleted or moved away since must not stop the others
      ;({ here: moves, gone } = await findMissing(folder, moves))
      await renameAll(folder, moves)
    } catch (error) {
      console.error(error)
      failure = error
    }
    const stranded = failure instanceof RenameError ? failure.stranded : []

    // Moving a file makes the old File objects unreadable, even when it was moved back
    const nowCalled = new Map(moves.map((move) => [move.id, failure ? (stranded.find((s) => s.was === move.from)?.now ?? move.from) : move.to]))
    const fresh = new Map<string, Pick<Item, "handle" | "file">>()
    for (const move of moves) {
      try {
        const handle = (await folder.getFileHandle(nowCalled.get(move.id)!)) as MovableHandle
        fresh.set(move.id, { handle, file: await handle.getFile() })
      } catch (error) {
        console.error(error)
      }
    }
    const freed = new Set([...moves, ...gone].map((move) => move.from))
    setFolderNames((old) => [...old.filter((name) => !freed.has(name)), ...nowCalled.values()])
    if (failure) {
      // What can still be taken back starts from the names the files have now
      setLastRename((old) => {
        const left = old?.moves.map((move) => ({ ...move, from: nowCalled.get(move.id) ?? move.from })).filter((move) => move.from !== move.to)
        return old && left?.length ? { ...old, moves: left } : null
      })
    } else setLastRename(isUndo || moves.length === 0 ? null : { folder, moves: moves.map(({ id, from, to }) => ({ id, from: to, to: from })) })
    // Older steps point at files that have moved since, so they are forgotten
    const goneIds = new Set(gone.map((move) => move.id))
    reset((old) => ({
      ...old,
      ticked: new Set([...old.ticked].filter((id) => !goneIds.has(id))),
      items: old.items.filter((item) => !goneIds.has(item.id)).map((item) => {
        const savedName = nowCalled.get(item.id)
        if (savedName === undefined) return item
        const now = { ...item, ...fresh.get(item.id), savedName }
        return failure ? now : { ...now, name: savedName, typed: undefined }
      }),
    }))
    const skipped = gone.length ? ` No longer in the folder, so skipped: ${gone.map((move) => `"${move.from}"`).join(", ")}.` : ""
    if (!failure) {
      setRule(clearedRule)
      setNotice(
        isUndo
          ? { text: `${files(moves.length).toLowerCase()} got the old ${moves.length === 1 ? "name" : "names"} back.${skipped}` }
          : {
              text: `Renamed ${files(moves.length).toLowerCase()}. The created dates stay the same, but Windows may show today as the modified date.${skipped}`,
            },
      )
    } else if (stranded.length > 0) {
      setNotice({
        text: `Renaming stopped, and these files couldn't get their names back: ${stranded.map((s) => `"${s.was}" is now "${s.now}"`).join(", ")}. Nothing was deleted. (${(failure as Error).message})`,
        isError: true,
      })
    } else if (isUndo) {
      setNotice({ text: `The old names couldn't come back, so every file keeps its new name for now. (${(failure as Error).message}) Fix that, then press Undo Rename again.`, isError: true })
    } else {
      setNotice({ text: `Renaming stopped, and every file has the name it had before. (${(failure as Error).message}) You can download copies instead.`, isError: true })
    }
    setIsWorking(false)
  }

  const download = async () => {
    const chosen = items.filter((item) => ticked.has(item.id))
    setIsWorking(true)
    let content: Blob
    let name: string
    try {
      if (freshDates && chosen.length === 1) {
        content = chosen[0].file
        name = plan.get(chosen[0].id)!
      } else {
        const zip = new JSZip()
        for (const item of chosen) {
          const date = new Date(freshDates ? Date.now() : item.file.lastModified)
          // JSZip writes the UTC clock into the ZIP, but unzipping reads it as local time
          date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
          zip.file(plan.get(item.id)!, item.file, { date })
        }
        content = await zip.generateAsync({ type: "blob" })
        name = "Renamed Files.zip"
      }
    } catch (error) {
      console.error(error)
      setNotice({ text: "A file couldn't be read, so nothing was downloaded. It may have changed since you chose it. Choose your files again.", isError: true })
      return
    } finally {
      setIsWorking(false)
    }
    const url = URL.createObjectURL(content)
    const link = document.createElement("a")
    link.href = url
    link.download = name
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    setNotice({
      text:
        !freshDates && marksDownloads
          ? "Downloaded. To keep the dates, right-click the ZIP, choose Properties, tick Unblock and press OK. Then extract it."
          : `Downloaded ${files(chosen.length).toLowerCase()}.`,
    })
  }

  const showProblem = () => {
    const row = rows.current?.querySelector(`[data-id="${problems.keys().next().value}"]`)
    row?.scrollIntoView({ block: "center" })
    row?.querySelector<HTMLElement>(".tape")?.focus()
  }

  // ---------- The page ----------

  const pickers = (
    <>
      <button type="button" className="button button--big" onClick={() => (canOpenFolders ? openFolder(pickFolder) : folderInput.current?.click())}>
        <FolderIcon />
        {canOpenFolders ? "Open A Folder" : "Choose A Folder"}
      </button>
      <button type="button" className="button button--big button--plain" onClick={() => fileInput.current?.click()}>
        <FilesIcon />
        Choose Files
      </button>
    </>
  )
  const hasProblems = problems.size > 0
  const canDownload = ticked.size > 0 && !hasProblems && !isWorking && !isCatchingUp

  return (
    <div
      className={`app ${isStart ? "" : "has-files"} ${isDropping ? "is-dropping" : ""}`}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return
        e.preventDefault()
        setIsDropping(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsDropping(false)
      }}
      onDrop={onPageDrop}
    >
      <input ref={fileInput} type="file" multiple hidden onChange={(e) => (addFiles([...(e.target.files ?? [])]), (e.target.value = ""))} />
      <input ref={folderInput} type="file" multiple hidden {...{ webkitdirectory: "" }} onChange={(e) => (addFiles([...(e.target.files ?? [])]), (e.target.value = ""))} />

      {isStart ? (
        <main className="start">
          <h1>Bulk File Renamer</h1>
          <p className="start__lead">Drop a folder or some files here, type one name, and see every new name before anything changes.</p>
          <div className="start__buttons">{pickers}</div>
          {canOpenFolders && (
            <button type="button" className="text-button start__nested" onClick={() => folderInput.current?.click()}>
              Copy A Folder With Its Subfolders
            </button>
          )}
          {notice && <p className={`notice ${notice.isError ? "is-error" : ""}`} role="status">{notice.text}</p>}
          <ul className="sample" aria-label="Example">
            {["IMG_4021.jpg", "IMG_4022.jpg", "DSC00317.jpg"].map((old, i) => (
              <li key={old}>
                <span>{old}</span>
                <b className="tape is-changed">Beach Trip ({i + 1}).jpg</b>
              </li>
            ))}
          </ul>
          <p className="start__note">
            {canOpenFolders ? "Open A Folder renames the real files. Choose Files gives you renamed copies in a ZIP. " : "You get renamed copies in a ZIP. To rename the real files, use Chrome or Edge. "}
            Nothing leaves your computer.
          </p>
        </main>
      ) : (
        <>
          <aside className="panel" inert={isBusy}>
            <header className="panel__top">
              <h1>Bulk File Renamer</h1>
              <p>
                <b>{folder ? folder.name : files(items.length)}</b>
                <button type="button" className="text-button" onClick={startOver}>
                  Start Over
                </button>
              </p>
            </header>

            <section>
              <h2>New Names</h2>
              <RulePanel rule={rule} onChange={(changes) => setRule((old) => ({ ...old, ...changes }))} tickedCount={ticked.size} />
              <button type="button" className="button button--plain" disabled={!canKeep || hasProblems || isCatchingUp} onClick={keepNames} title="Keep these names in the list, then change them again or tick other files">
                Keep And Change More
              </button>
            </section>

            <section className="save">
              <p className="save__count" role="status">
                {hasProblems ? (
                  <button type="button" className="text-button is-wrong" onClick={showProblem}>
                    {problems.size === 1 ? "1 name needs fixing" : `${problems.size.toLocaleString()} names need fixing`}
                  </button>
                ) : ticked.size === 0 ? (
                  "Tick the files you want to rename"
                ) : changed.length > 0 ? (
                  `${changed.length.toLocaleString()} of ${files(items.length).toLowerCase()} will change`
                ) : isActive(rule) ? (
                  "Every name is already right"
                ) : (
                  "No new names yet"
                )}
              </p>
              {waiting.length > 0 && (
                <p className="save__waiting">
                  {waiting.length.toLocaleString()} more with a new name {waiting.length === 1 ? "is" : "are"} not ticked
                  <button type="button" className="text-button" onClick={() => tick((old) => new Set([...old.ticked, ...waiting.map((item) => item.id)]))}>
                    Tick {waiting.length === 1 ? "It" : "Them"}
                  </button>
                </p>
              )}
              {folder && (
                <button
                  type="button"
                  className="button button--big"
                  disabled={changed.length === 0 || hasProblems || isWorking || isCatchingUp}
                  onClick={() => renameFiles(folder, changed.map((item) => ({ id: item.id, from: item.savedName, to: plan.get(item.id)! })))}
                >
                  {isWorking ? "Working…" : changed.length ? `Rename ${files(changed.length)}` : "Rename"}
                </button>
              )}
              <button type="button" className={`button ${folder ? "button--plain" : "button--big"}`} disabled={!canDownload} onClick={download}>
                {isWorking && !folder ? "Working…" : folder ? "Download Copies" : `Download ${files(ticked.size)}`}
              </button>
              <div className="dates">
                <span id="dates">Dates on downloads</span>
                <div className="choices choices--two" role="radiogroup" aria-labelledby="dates">
                  {[false, true].map((fresh) => (
                    <label key={String(fresh)}>
                      <input type="radio" name="dates" checked={freshDates === fresh} onChange={() => setFreshDates(fresh)} />
                      <span>{fresh ? "Set To Now" : "Keep"}</span>
                    </label>
                  ))}
                </div>
              </div>
            </section>
          </aside>

          <main className="files" inert={isBusy}>
            <div className="tools">
              <label className="tools__all">
                <input
                  type="checkbox"
                  checked={items.length > 0 && ticked.size === items.length}
                  ref={(box) => {
                    if (box) box.indeterminate = ticked.size > 0 && ticked.size < items.length
                  }}
                  onChange={() => tickAll(ticked.size < items.length)}
                />
                {ticked.size.toLocaleString()} of {items.length.toLocaleString()} ticked
              </label>
              <div className="tools__sort">
                <span>Sort</span>
                {(["name", "date"] as const).map((by) => (
                  <button key={by} type="button" className="chip" aria-pressed={sort.by === by} onClick={() => sortBy(by)}>
                    {by === "name" ? (sort.by === by && sort.down ? "Name Z–A" : "Name A–Z") : sort.by === by && !sort.down ? "Oldest First" : "Newest First"}
                  </button>
                ))}
              </div>
              <div className="tools__end">
                <button type="button" className="chip" aria-pressed={view === "pictures"} onClick={() => setView(view === "list" ? "pictures" : "list")}>
                  Big Pictures
                </button>
                <button type="button" className="chip" disabled={past.length === 0} onClick={undo} title="Ctrl+Z">
                  <UndoIcon />
                  Undo
                </button>
                {!folder && (
                  <button type="button" className="chip" onClick={() => fileInput.current?.click()}>
                    Add Files
                  </button>
                )}
              </div>
            </div>

            {(notice || lastRename) && (
              <p className={`notice ${notice?.isError ? "is-error" : ""}`} role="status">
                {notice?.text ?? "You can still take back the last rename."}
                {lastRename && (
                  <button type="button" className="text-button" onClick={() => renameFiles(lastRename.folder, lastRename.moves, true)}>
                    Undo Rename
                  </button>
                )}
              </p>
            )}

            <ol ref={rows} className={`rows rows--${view}`} onDragOver={(e) => drag && e.preventDefault()} onDrop={onRowsDrop} onDragEnd={() => setDrag(null)}>
              {items.map((item, i) => (
                <FileRow
                  key={item.id}
                  item={item}
                  position={i + 1}
                  isLast={i === items.length - 1}
                  isTicked={ticked.has(item.id)}
                  isMoving={moving.has(item.id)}
                  drop={drag?.over?.id === item.id && !moving.has(item.id) ? drag.over.side : null}
                  planned={plan.get(item.id)!}
                  problem={problems.get(item.id)}
                  actions={actions}
                />
              ))}
            </ol>
          </main>
        </>
      )}
    </div>
  )
}
