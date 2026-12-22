// Renaming files where they are, through the File System Access API (Chrome and Edge).
// A download always gets today's creation date; renaming the real file keeps it.

/** `move` is missing from TypeScript's own types */
export interface MovableHandle extends FileSystemFileHandle {
  move(newName: string): Promise<void>
}

interface PickerWindow {
  showDirectoryPicker?: (options: { mode: "readwrite" }) => Promise<FileSystemDirectoryHandle>
}

export const canOpenFolders = "showDirectoryPicker" in globalThis

export async function openFolder(): Promise<{ folder: FileSystemDirectoryHandle; found: { handle: MovableHandle; file: File }[] }> {
  const folder = await (globalThis as PickerWindow).showDirectoryPicker!({ mode: "readwrite" })
  const found: { handle: MovableHandle; file: File }[] = []
  for await (const entry of folder.values()) {
    if (entry.kind === "file") found.push({ handle: entry as MovableHandle, file: await (entry as FileSystemFileHandle).getFile() })
  }
  return { folder, found }
}

export interface Rename {
  from: string
  to: string
}

/** A file that could not be given its old name back */
export interface Stranded {
  now: string
  was: string
}

export class RenameError extends Error {
  stranded: Stranded[]
  constructor(message: string, stranded: Stranded[]) {
    super(message)
    this.stranded = stranded
  }
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** The first new name used twice, or already taken by a file that isn't being renamed (Windows ignores case) */
export function findClash(names: string[], otherNames: string[] = []): string | null {
  const taken = new Set(otherNames.map((name) => name.toLowerCase()))
  for (const name of names) {
    if (taken.has(name.toLowerCase())) return name
    taken.add(name.toLowerCase())
  }
  return null
}

/** The first name Windows or the browser would refuse */
export function findBadName(names: string[]): string | null {
  const bad = (name: string) =>
    /[<>:"/\\|?*]/.test(name) ||
    [...name].some((c) => c < " ") ||
    /^[.\s]|[.\s~]$/.test(name) ||
    /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name) ||
    /\.(lnk|url|scf)$/i.test(name) ||
    name.length > 240
  return names.find(bad) ?? null
}

/** Whether anything, file or folder, has this name right now */
async function exists(folder: FileSystemDirectoryHandle, name: string): Promise<boolean> {
  try {
    await folder.getFileHandle(name)
    return true
  } catch (error) {
    const kind = (error as DOMException).name
    if (kind === "NotFoundError") return false
    if (kind === "TypeMismatchError") return true
    throw error
  }
}

/** `move` replaces an existing file without asking, so look first, every time */
async function moveSafely(folder: FileSystemDirectoryHandle, from: string, to: string): Promise<void> {
  if (await exists(folder, to)) throw new Error(`"${to}" already exists in this folder.`)
  const handle = (await folder.getFileHandle(from)) as MovableHandle
  try {
    await handle.move(to)
  } catch (error) {
    // The browser can report a failure after the file has already moved
    if ((await exists(folder, to)) && !(await exists(folder, from))) return
    throw error
  }
}

/**
 * Renames straight to the new name whenever it is free. Only files that swap names, or change
 * nothing but upper and lower case, pass through a temporary name, which contains the old one.
 * If anything fails, every step is undone; a RenameError lists the files that couldn't be.
 */
export async function renameAll(folder: FileSystemDirectoryHandle, renames: Rename[]): Promise<void> {
  const done: Rename[] = []
  const step = async (from: string, to: string) => {
    await moveSafely(folder, from, to)
    done.push({ from, to })
  }
  const waiting = renames.map((r) => ({ ...r }))
  try {
    while (waiting.length > 0) {
      const next = waiting.findIndex((r) => !waiting.some((other) => same(other.from, r.to)))
      if (next >= 0) {
        const [r] = waiting.splice(next, 1)
        await step(r.from, r.to)
      } else {
        // Every name left is held by another waiting file, so one steps aside
        const r = waiting[0]
        const aside = `renaming-${Date.now().toString(36)}-${r.from}`
        await step(r.from, aside)
        r.from = aside
      }
    }
  } catch (error) {
    // Undo newest first, so each old name is free again when it is needed
    const current = new Map<string, string>()
    for (const { from, to } of done.reverse()) {
      const now = current.get(to) ?? to
      current.delete(to)
      try {
        if (now !== to) throw new Error("A later step could not be undone")
        await moveSafely(folder, to, from)
      } catch {
        current.set(from, now)
      }
    }
    const stranded = [...current].map(([was, now]) => ({ was, now }))
    throw new RenameError(error instanceof Error ? error.message : String(error), stranded)
  }
}
