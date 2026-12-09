// Library sources: picking a folder or a single story, remembering the folder between visits,
// reading stories (with a parsed-metadata cache) and matching author profile pictures.

import { db } from "./db.js"
import { storyMeta } from "./story.js"
import { pool } from "./ui.js"

const STORY_EXT = /\.(md|markdown)$/i
const IMAGE_EXT = /\.(jpe?g|png|webp|avif|gif|bmp|svg)$/i
const PROFILE_DIR = /^(profiles?|authors?)$/i

export const lib = {
  name: "", // folder name
  handle: null,
  stories: [],
  progress: new Map(), // id → progress record
  profiles: new Map(), // normalized author → File
}

const listeners = new Set()
export const onLibraryChange = (fn) => listeners.add(fn)
const changed = () => listeners.forEach((fn) => fn())

export const normalizeName = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()

export async function ensurePermission(handle, { request = true } = {}) {
  const opts = { mode: "read" }
  if (!handle?.queryPermission) return true // OPFS handles in tests
  if ((await handle.queryPermission(opts)) === "granted") return true
  if (!request) return false
  try {
    return (await handle.requestPermission(opts)) === "granted"
  } catch {
    return false // no user activation
  }
}

export async function pickFolder() {
  let handle
  try {
    handle = await window.showDirectoryPicker({ id: "mc-stories", mode: "read" })
  } catch (error) {
    if (error.name !== "AbortError") console.warn(error)
    return false
  }
  return openDirectory(handle)
}

/** Shows the file picker and returns a story object (not added to the library), or null. */
export async function pickFile() {
  try {
    const [handle] = await window.showOpenFilePicker({
      id: "mc-story",
      types: [{ description: "Markdown stories", accept: { "text/markdown": [".md", ".markdown"] } }],
    })
    return storyFromFile(handle)
  } catch (error) {
    if (error.name !== "AbortError") console.warn(error)
    return null
  }
}

/** Builds a story object from a file handle or File (used for single files and dropped files). */
export async function storyFromFile(handleOrFile) {
  const file = handleOrFile.getFile ? await handleOrFile.getFile() : handleOrFile
  const text = await file.text()
  const meta = storyMeta(text, file.name)
  const existing = lib.stories.find((s) => s.id === file.name)
  return { id: file.name, fileName: file.name, file, ...meta, profile: existing?.profile || profileFor(meta.author) }
}

let openSeq = 0

/** Reads a folder: stories at its root, author pictures from a profile/ sub-folder. */
export async function openDirectory(handle, { remember = true } = {}) {
  const seq = ++openSeq
  if (!(await ensurePermission(handle))) return false
  const storyHandles = []
  const profiles = new Map()
  for await (const entry of handle.values()) {
    if (entry.kind === "file" && STORY_EXT.test(entry.name)) storyHandles.push(entry)
    else if (entry.kind === "directory" && PROFILE_DIR.test(entry.name)) {
      for await (const img of entry.values()) {
        if (img.kind === "file" && IMAGE_EXT.test(img.name)) profiles.set(normalizeName(img.name.replace(/\.[^.]+$/, "")), img)
      }
    }
  }
  const cached = new Map((await db.all("meta")).map((m) => [m.id, m]))
  const stories = []
  await pool(storyHandles, 8, async (fh) => {
    try {
      const file = await fh.getFile()
      const key = `${file.size}|${file.lastModified}`
      let meta = cached.get(file.name)?.key === key ? cached.get(file.name).meta : null
      if (!meta) {
        meta = storyMeta(await file.text(), file.name)
        db.put("meta", { id: file.name, key, meta })
      }
      stories.push({ id: file.name, fileName: file.name, handle: fh, ...meta })
    } catch (error) {
      console.warn(`Couldn't read ${fh.name}`, error)
    }
  })
  if (seq !== openSeq) return false
  const progress = await db.all("progress")
  lib.name = handle.name
  lib.handle = handle
  for (const url of profileUrls.values()) URL.revokeObjectURL(url)
  profileUrls.clear()
  lib.profiles = new Map()
  // Profile files resolve lazily; keep handles and look them up per author.
  for (const [k, v] of profiles) lib.profiles.set(k, v)
  for (const s of stories) s.profile = profileFor(s.author)
  lib.stories = stories
  lib.progress = new Map(progress.map((p) => [p.id, p]))
  if (remember) await db.put("kv", handle, "libraryRoot")
  changed()
  return true
}

function profileFor(author) {
  return lib.profiles.get(normalizeName(author)) || null
}

const profileUrls = new Map()
/** Object URL for an author's picture, or null. */
export async function profileUrl(story) {
  if (!story.profile) return null
  if (profileUrls.has(story.profile)) return profileUrls.get(story.profile)
  try {
    const file = story.profile.getFile ? await story.profile.getFile() : story.profile
    const url = URL.createObjectURL(file)
    profileUrls.set(story.profile, url)
    return url
  } catch {
    return null
  }
}

export async function readStoryText(story) {
  const file = story.file || (await story.handle.getFile())
  return file.text()
}

/** Last folder from a previous visit: "none", "needs-permission" (needs a click) or "loaded". */
export async function restoreLastFolder() {
  const handle = await db.get("kv", "libraryRoot")
  if (!handle) return { state: "none" }
  if (!(await ensurePermission(handle, { request: false }))) return { state: "needs-permission", name: handle.name, handle }
  return { state: (await openDirectory(handle, { remember: false })) ? "loaded" : "none", name: handle.name }
}

export const forgetLastFolder = () => db.delete("kv", "libraryRoot")

export async function saveProgress(id, record) {
  const next = { ...(lib.progress.get(id) || {}), ...record, id }
  lib.progress.set(id, next)
  await db.put("progress", next)
  return next
}

export const progressOf = (id) => lib.progress.get(id)

export async function refreshProgress() {
  lib.progress = new Map((await db.all("progress")).map((p) => [p.id, p]))
}
