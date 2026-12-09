// Ambience: a looping video (with its sound) behind the open book, from a folder picked once.
// Files stream from disk through object URLs, so multi-gigabyte videos are fine.

import { db } from "./db.js"
import { ensurePermission } from "./library.js"
import { settings, save } from "./settings.js"
import { $, icon } from "./ui.js"

const MEDIA = /\.(webm|mp4|m4v|mkv|mov|ogv|mp3|m4a|ogg|opus|wav|flac)$/i

const A = { handle: null, files: [], url: "", current: "", active: false }

export function initAmbience() {
  const video = $("ambVideo")
  $("ambSelect").addEventListener("change", (e) => play(e.target.value))
  $("ambVolume").addEventListener("input", (e) => {
    save({ volume: Number(e.target.value), muted: false })
    applyAudio()
  })
  $("ambDimRange").addEventListener("input", (e) => {
    save({ dim: Number(e.target.value) })
    applyDim()
  })
  $("ambMute").addEventListener("click", toggleMute)
  $("ambChoose").addEventListener("click", chooseFolder)
  $("rAmbBtn").addEventListener("click", () => togglePanel())
  video.addEventListener("playing", () => video.classList.add("playing"))
  video.addEventListener("error", () => {
    if (!video.getAttribute("src")) return
    video.classList.remove("playing")
    note(`Chrome can't play “${A.current}”. Try a .webm or .mp4 file.`)
  })
  document.addEventListener("visibilitychange", () => {
    if (!A.active || !A.current) return
    if (document.hidden) pause()
    else video.play().catch(() => {})
  })
  addEventListener("pagehide", rememberTime)
  $("ambVolume").value = settings.volume
  $("ambDimRange").value = settings.dim
  applyAudio()
  applyDim()
}

/** Called when the reader opens (inside the click, so a permission prompt is allowed). */
export async function activate() {
  A.active = true
  if (!A.handle) A.handle = (await db.get("kv", "ambienceRoot")) || null
  if (!A.handle) {
    fillSelect()
    note("Pick a folder of ambience videos to play behind your book.")
    return
  }
  if (!(await ensurePermission(A.handle))) {
    note(`Click “Choose Ambience Folder” to allow “${A.handle.name}” again.`)
    fillSelect()
    return
  }
  if (!A.active) return
  if (!A.files.length) await scan()
  if (!A.active) return
  const name = A.files.some((f) => f.name === settings.ambience) ? settings.ambience : A.files[0]?.name || ""
  fillSelect()
  if (name) play(name)
}

export function deactivate() {
  A.active = false
  pause()
}

async function scan() {
  const files = []
  try {
    for await (const entry of A.handle.values()) if (entry.kind === "file" && MEDIA.test(entry.name)) files.push(entry)
  } catch (error) {
    console.warn(error)
    note(`Couldn't read “${A.handle.name}”. Choose the folder again.`)
  }
  files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  A.files = files
  if (!files.length) note(`No videos found in “${A.handle.name}”.`)
  else note("")
}

export async function chooseFolder() {
  try {
    A.handle = await window.showDirectoryPicker({ id: "mc-ambience", mode: "read", startIn: "videos" })
  } catch (error) {
    if (error.name !== "AbortError") console.warn(error)
    return
  }
  await db.put("kv", A.handle, "ambienceRoot")
  A.files = []
  rememberTime()
  A.current = ""
  await scan()
  if (!A.files.length) stopVideo()
  fillSelect()
  if (A.active && A.files[0]) play(settings.ambience && A.files.some((f) => f.name === settings.ambience) ? settings.ambience : A.files[0].name)
}

/** Used by tests to point ambience at a folder without the picker. */
export async function useFolder(handle) {
  A.handle = handle
  A.files = []
  await db.put("kv", handle, "ambienceRoot")
  await scan()
  fillSelect()
}

function fillSelect() {
  const select = $("ambSelect")
  const none = new Option("None", "")
  select.replaceChildren(none, ...A.files.map((f) => new Option(f.name.replace(MEDIA, ""), f.name)))
  select.value = A.current || ""
  select.disabled = !A.files.length
}

async function play(name) {
  const video = $("ambVideo")
  rememberTime()
  if (!name) {
    A.current = ""
    save({ ambience: "" })
    stopVideo()
    fillSelect()
    return
  }
  if (name === A.current && video.getAttribute("src")) {
    if (A.active) video.play().catch(() => {})
    return
  }
  const entry = A.files.find((f) => f.name === name)
  if (!entry) return
  let file
  try {
    file = await entry.getFile()
  } catch {
    note(`“${name}” is no longer in the folder.`)
    return
  }
  stopVideo()
  A.current = name
  A.url = URL.createObjectURL(file)
  save({ ambience: name })
  $("ambSelect").value = name
  video.src = A.url
  const t = settings.ambienceTimes?.[name]
  const url = A.url
  if (t) video.addEventListener("loadedmetadata", () => {
    if (A.url === url) video.currentTime = Math.min(t, Math.max(0, video.duration - 1))
  }, { once: true })
  applyAudio()
  if (A.active) video.play().catch((e) => e.name === "NotAllowedError" && note("Click the page to start the ambience sound."))
}

function stopVideo() {
  const video = $("ambVideo")
  video.pause()
  video.classList.remove("playing")
  video.removeAttribute("src")
  video.load()
  if (A.url) URL.revokeObjectURL(A.url)
  A.url = ""
}

function pause() {
  rememberTime()
  $("ambVideo").pause()
}

function rememberTime() {
  const video = $("ambVideo")
  if (!A.current || !video.getAttribute("src") || !Number.isFinite(video.currentTime)) return
  save({ ambienceTimes: { ...settings.ambienceTimes, [A.current]: video.currentTime } })
}

function applyAudio() {
  const video = $("ambVideo")
  video.volume = settings.volume
  video.muted = settings.muted
  $("ambMute").innerHTML = icon(settings.muted || settings.volume === 0 ? "mute" : "volume")
  $("ambMute").setAttribute("aria-pressed", String(settings.muted))
  $("ambVolume").value = settings.muted ? 0 : settings.volume
}

function applyDim() {
  $("reader").style.setProperty("--dim", settings.dim)
}

export function toggleMute() {
  save({ muted: !settings.muted })
  applyAudio()
  // A muted autoplay may have been allowed where sound wasn't; retry with sound now (user gesture).
  if (A.active && A.current) $("ambVideo").play().catch(() => {})
}

export function togglePanel(force) {
  const panel = $("ambPanel")
  panel.hidden = force === undefined ? !panel.hidden : !force
  $("rAmbBtn").setAttribute("aria-expanded", String(!panel.hidden))
}

function note(text) {
  $("ambNote").textContent = text
}

export const ambienceState = A
