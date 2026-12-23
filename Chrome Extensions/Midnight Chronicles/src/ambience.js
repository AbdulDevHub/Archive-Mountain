// Ambience: a looping video (with its sound) behind the open book, or a silent moving gradient.
// Three scenes ship with the extension (two videos in `ambience/`, one drawn in CSS); a folder of your own videos can be added too.
// Folder files stream from disk through object URLs, so multi-gigabyte videos are fine.
//
// A scene is identified by an id: "builtin:<name>", "file:<name in the folder>" or "none".

import { db } from "./db.js"
import { ensurePermission } from "./library.js"
import { settings, save } from "./settings.js"
import { $, closeVoicePanel, icon } from "./ui.js"

const MEDIA = /\.(webm|mp4|m4v|mkv|mov|ogv|mp3|m4a|ogg|opus|wav|flac)$/i

export const BUILT_IN = [
  { id: "builtin:cozy-cottage", name: "Cozy Country Cottage", url: "ambience/cozy-cottage.webm" },
  { id: "builtin:brown-noise", name: "Smoothed Brown Noise", url: "ambience/brown-noise.webm", dim: 0 },
  { id: "builtin:gradient", name: "Flowing Gradient", dim: 0 }, // no file: #ambGradient in styles/reader.css
]
const DEFAULT_SCENE = BUILT_IN[0].id

const DUCKED = 0.4 // share of the ambience volume left while the voice reads
const A = { handle: null, files: [], url: "", current: "", active: false, ducked: false, level: 1 }

export function initAmbience() {
  const video = $("ambVideo")
  $("ambSelect").addEventListener("change", (e) => play(e.target.value))
  $("ambVolume").addEventListener("input", (e) => {
    save({ volume: Number(e.target.value), muted: false })
    applyAudio()
  })
  $("ambDimRange").addEventListener("input", (e) => {
    save({ dims: { ...settings.dims, [A.current || "none"]: Number(e.target.value) } })
    applyDim()
  })
  $("ambMute").addEventListener("click", toggleMute)
  $("ambChoose").addEventListener("click", chooseFolder)
  $("rAmbBtn").addEventListener("click", () => togglePanel())
  video.addEventListener("playing", () => video.classList.add("playing"))
  video.addEventListener("error", () => {
    if (!video.getAttribute("src")) return
    video.classList.remove("playing")
    note(`Chrome can't play “${labelOf(A.current)}”.`)
  })
  document.addEventListener("visibilitychange", () => {
    if (!A.active || !A.current) return
    if (document.hidden && A.ducked) return // still listening: the room keeps its sound
    if (document.hidden) pause()
    else if (video.getAttribute("src")) video.play().catch(() => {})
  })
  addEventListener("pagehide", rememberTime)
  $("ambVolume").value = settings.volume
  applyAudio()
  applyDim()
}

/** Called when the reader opens: plays the last scene (an included one by default). */
export async function activate() {
  A.active = true
  if (!A.handle) A.handle = (await db.get("kv", "ambienceRoot")) || null
  // Your own folder only joins the list while Chrome still allows it without asking.
  if (A.handle && !A.files.length && (await ensurePermission(A.handle, { request: false }))) await scan()
  if (!A.active) return
  fillSelect()
  if (sceneExists(settings.ambience)) return play(settings.ambience)
  // A scene from your folder that Chrome needs you to allow again: play the default for now,
  // but keep your choice so it comes back after reconnecting.
  const waiting = settings.ambience?.startsWith("file:") && A.handle
  play(DEFAULT_SCENE, { persist: !waiting })
  if (waiting) note(`Click “Add Your Own Videos” to reconnect ${A.handle.name}.`)
}

export function deactivate() {
  A.active = false
  pause()
}

const fileId = (name) => `file:${name}`
const sceneExists = (id) => id === "none" || BUILT_IN.some((b) => b.id === id) || A.files.some((f) => fileId(f.name) === id)

function labelOf(id) {
  if (id.startsWith("file:")) return id.slice(5).replace(MEDIA, "")
  return BUILT_IN.find((b) => b.id === id)?.name || id
}

async function scan() {
  const files = []
  try {
    for await (const entry of A.handle.values()) if (entry.kind === "file" && MEDIA.test(entry.name)) files.push(entry)
  } catch (error) {
    console.warn(error)
    note(`Couldn't read “${A.handle.name}”. Add the folder again.`)
  }
  files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  A.files = files
  note(files.length ? "" : `No videos found in “${A.handle.name}”.`)
}

export async function chooseFolder() {
  // The saved folder just needs Chrome's permission again (this click allows asking).
  if (A.handle && !A.files.length && (await ensurePermission(A.handle))) {
    await scan()
    fillSelect()
    if (A.active) play(sceneExists(settings.ambience) ? settings.ambience : A.files[0] ? fileId(A.files[0].name) : DEFAULT_SCENE)
    return
  }
  let handle
  try {
    handle = await window.showDirectoryPicker({ id: "mc-ambience", mode: "read", startIn: "videos" })
  } catch (error) {
    if (error.name !== "AbortError") console.warn(error)
    return
  }
  await useFolder(handle)
  if (A.active && A.files[0]) play(fileId(A.files[0].name))
}

/** Adds a folder of your own videos to the scene list and makes its first video the scene. */
export async function useFolder(handle) {
  A.handle = handle
  A.files = []
  await db.put("kv", handle, "ambienceRoot")
  await scan()
  if (A.files[0]) save({ ambience: fileId(A.files[0].name) })
  fillSelect()
}

function fillSelect() {
  const select = $("ambSelect")
  const included = document.createElement("optgroup")
  included.label = "Included"
  included.append(...BUILT_IN.map((b) => new Option(b.name, b.id)))
  const groups = [new Option("None", "none"), included]
  if (A.files.length) {
    const own = document.createElement("optgroup")
    own.label = A.handle?.name || "Your Videos"
    own.append(...A.files.map((f) => new Option(f.name.replace(MEDIA, ""), fileId(f.name))))
    groups.push(own)
  }
  select.replaceChildren(...groups)
  select.value = A.current || "none"
}

let picks = 0
async function play(id, { persist = true } = {}) {
  const video = $("ambVideo")
  const pick = ++picks
  rememberTime()
  if (!id || id === "none") {
    A.current = ""
    $("ambGradient").hidden = true
    if (persist) save({ ambience: "none" })
    stopVideo()
    fillSelect()
    applyDim()
    return
  }
  if (id === "builtin:gradient") {
    stopVideo()
    A.current = id
    $("ambGradient").hidden = false
    if (persist) save({ ambience: id })
    fillSelect()
    note("")
    applyDim()
    return
  }
  if (id === A.current && video.getAttribute("src")) {
    if (A.active) video.play().catch(() => {})
    return
  }
  let src
  if (id.startsWith("builtin:")) src = BUILT_IN.find((b) => b.id === id)?.url
  else {
    const entry = A.files.find((f) => fileId(f.name) === id)
    if (!entry) return
    try {
      const file = await entry.getFile()
      if (pick !== picks) return // another scene was picked meanwhile
      src = URL.createObjectURL(file)
    } catch {
      if (pick !== picks) return
      $("ambSelect").value = A.current || "none"
      note(`“${labelOf(id)}” is no longer in the folder.`)
      return
    }
  }
  if (!src) return
  stopVideo()
  A.current = id
  $("ambGradient").hidden = true
  if (src.startsWith("blob:")) A.url = src
  if (persist) save({ ambience: id })
  $("ambSelect").value = id
  note("")
  video.src = src
  const t = settings.ambienceTimes?.[id]
  if (t) {
    video.addEventListener(
      "loadedmetadata",
      () => {
        if (A.current === id) video.currentTime = Math.min(t, Math.max(0, video.duration - 1))
      },
      { once: true },
    )
  }
  applyAudio()
  applyDim()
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
  video.volume = settings.volume * A.level
  video.muted = settings.muted
  $("ambMute").innerHTML = icon(settings.muted || settings.volume === 0 ? "mute" : "volume")
  $("ambMute").setAttribute("aria-pressed", String(settings.muted))
  $("ambVolume").value = settings.muted ? 0 : settings.volume
}

let fade = 0
/** Softens the ambience under the reading voice, and brings it back afterwards. */
export function duck(on) {
  A.ducked = on
  clearInterval(fade)
  fade = setInterval(() => {
    const target = A.ducked ? DUCKED : 1
    A.level = Math.abs(target - A.level) < 0.03 ? target : A.level + Math.sign(target - A.level) * 0.03
    $("ambVideo").volume = settings.volume * A.level
    if (A.level === target) clearInterval(fade)
  }, 30)
  if (!on && document.hidden) pause()
}

/** Each scene keeps its own dimming. The brown noise and the gradient start with none, to show their true colours. */
function applyDim() {
  const dim = settings.dims[A.current || "none"] ?? BUILT_IN.find((b) => b.id === A.current)?.dim ?? settings.dim
  $("reader").style.setProperty("--dim", dim)
  $("ambDimRange").value = dim
}

export function toggleMute() {
  save({ muted: !settings.muted })
  applyAudio()
  // A muted autoplay may have been allowed where sound wasn't; retry with sound now (user gesture).
  if (A.active && $("ambVideo").getAttribute("src")) $("ambVideo").play().catch(() => {})
}

export function togglePanel(force) {
  const panel = $("ambPanel")
  panel.hidden = force === undefined ? !panel.hidden : !force
  $("rAmbBtn").setAttribute("aria-expanded", String(!panel.hidden))
  if (!panel.hidden) closeVoicePanel()
}

function note(text) {
  $("ambNote").textContent = text
}

export const ambienceState = A
