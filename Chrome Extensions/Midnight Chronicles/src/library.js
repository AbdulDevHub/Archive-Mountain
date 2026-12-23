// Library sources: picking a folder or a single story, remembering the folder between visits,
// reading stories (with a parsed-metadata cache) and matching author profile pictures.

import { db } from "./db.js"
import { storyMeta } from "./story.js"
import { pool } from "./ui.js"
import { readText } from "./plainText.js"

export const STORY_EXT = /\.(md|markdown|txt)$/i
const NOT_A_STORY = /^(readme|licen[cs]e|copying|changelog|credits|notes?|todo)\.txt$/i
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
      types: [{ description: "Stories", accept: { "text/markdown": [".md", ".markdown"], "text/plain": [".txt"] } }],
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
  const meta = storyMeta(await readText(file), file.name)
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
  // A .txt beside a markdown story of the same name is an older copy of it.
  const stem = (name) => name.replace(/\.[^.]+$/, "").toLowerCase()
  const marked = new Set(storyHandles.filter((h) => !/\.txt$/i.test(h.name)).map((h) => stem(h.name)))
  const wanted = storyHandles.filter((h) => !/\.txt$/i.test(h.name) || (!NOT_A_STORY.test(h.name) && !marked.has(stem(h.name))))
  const cached = new Map((await db.all("meta")).map((m) => [m.id, m]))
  const stories = []
  await pool(wanted, 8, async (fh) => {
    try {
      const file = await fh.getFile()
      const key = `${file.size}|${file.lastModified}`
      let meta = cached.get(file.name)?.key === key ? cached.get(file.name).meta : null
      if (!meta) {
        meta = storyMeta(await readText(file), file.name)
        db.put("meta", { id: file.name, key, meta })
      }
      stories.push({ id: file.name, fileName: file.name, handle: fh, ...meta })
    } catch (error) {
      console.warn(`Couldn't read ${fh.name}`, error)
    }
  })
  if (seq !== openSeq) return false
  await showStories({ name: handle.name, handle, stories, profiles })
  if (remember) await db.put("kv", handle, "libraryRoot")
  changed()
  return true
}

/**
 * Opens the public-domain books in demo/ (built by tools/make-demo.mjs). Their details come from
 * library.json; a book's text is only fetched when it is opened. Never remembered as the last folder.
 */
export async function openDemo() {
  const seq = ++openSeq
  const response = await fetch("demo/library.json")
  if (!response.ok) throw new Error(`demo/library.json: ${response.status}`)
  const stories = (await response.json()).map((story) => ({
    ...story,
    id: `demo/${story.fileName}`, // kept apart from a story of yours with the same file name
    file: { text: () => fetchText(`demo/${story.fileName}`) },
  }))
  if (seq !== openSeq) return false
  await showStories({ name: "Demo Library", handle: null, stories, profiles: new Map() })
  changed()
  return true
}

async function fetchText(path) {
  const response = await fetch(path)
  if (!response.ok) throw new Error(`${path}: ${response.status}`)
  return response.text()
}

/** Makes a set of stories the open library. Profile files resolve lazily, per author. */
async function showStories({ name, handle, stories, profiles }) {
  const progress = await db.all("progress")
  lib.name = name
  lib.handle = handle
  for (const url of profileUrls.values()) URL.revokeObjectURL(url)
  profileUrls.clear()
  lib.profiles = profiles
  for (const s of stories) s.profile = profileFor(s.author)
  lib.stories = stories
  lib.progress = new Map(progress.map((p) => [p.id, p]))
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
  return readText(file)
}

/** Last folder from a previous visit: "none", "needs-permission" (needs a click) or "loaded". */
export async function restoreLastFolder() {
  const seq = openSeq
  const handle = await db.get("kv", "libraryRoot")
  if (!handle) return { state: "none" }
  if (!(await ensurePermission(handle, { request: false }))) return { state: "needs-permission", name: handle.name, handle }
  if (seq !== openSeq) return { state: "none" } // something else was opened in the meantime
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
