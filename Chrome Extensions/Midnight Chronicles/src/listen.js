// Listening: reads the open book aloud, highlights the passage being read and turns the pages.
//
// Passages (speech.js) are spoken one at a time by the voice worker (tts.js), a few minutes ahead of
// the listener, and saved (clips.js). Two <audio> elements take turns, so one passage runs straight
// into the next. The reader calls the hooks in `voiceHooks` when pages change.

import * as reader from "./reader.js"
import * as ambience from "./ambience.js"
import { passagesOf, rangeIn, SPEECH_VERSION } from "./speech.js"
import { ENGINES, hasGpu, isDownloaded, setTtsEvents, sleep, speak, wake } from "./tts.js"
import { clearClips, clipBytes, getClip, putClip, toWav, trimSilence } from "./clips.js"
import { DEFAULT_VOICE, VOICES } from "./voices.js"
import { progressOf, saveProgress } from "./library.js"
import { createOrb } from "./orb.js"
import { settings, save } from "./settings.js"
import { $, closeVoicePanel, icon, toast } from "./ui.js"

const AHEAD = 600 // seconds of speech made ahead of the listener
const KEEP = 4 // passages kept behind, for stepping back
const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2]
const NAP = 120_000 // the voice frees its memory this long after a book is closed

const N = {
  on: false, // the listening controls are out
  playing: false,
  list: [],
  at: 0, // passage being read
  clips: new Map(), // passage index → { url, dur, blob }; url is "" for a passage the voice couldn't say
  run: 0, // changes when the voice or the book does, which ends the old run's making loop
  turn: 0, // changes with every jump, so an older one still waiting gives up
  page: -1, // the page the voice is on
  along: true, // the reader is looking at that page, so the book follows the voice
  spot: null,
  status: "",
  have: false, // the model is on this device, so loading it is not a download
  warm: false, // the voice has spoken since it was woken; the very first sentence takes much longer
}
export const listenState = N

const audios = [new Audio(), new Audio()]
let now = audios[0] // the one speaking; the other holds the next passage
const other = () => audios[now === audios[0] ? 1 : 0]

// ---------------------------------------------------------------------------
// Making audio
// ---------------------------------------------------------------------------

/** A short, stable name for a passage's audio (cyrb53 hash of its text). */
function keyOf({ text, pause }) {
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return [settings.voice, SPEECH_VERSION, pause, text.length, (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)].join("|")
}

let wakeMaker = null
let arrived = null

/** Keeps making passages, from the one being read up to AHEAD seconds past it. */
async function makeAhead(run) {
  let failures = 0
  while (run === N.run) {
    let i = N.at
    let ahead = 0
    while (N.clips.has(i)) ahead += N.clips.get(i++).dur
    if (i >= N.list.length || ahead >= AHEAD) {
      await new Promise((r) => (wakeMaker = r))
      continue
    }
    const passage = N.list[i]
    const key = keyOf(passage)
    let clip = await getClip(key)
    if (run !== N.run) return
    if (!clip) {
      try {
        setStatus("waking")
        await wake(settings.engine)
        if (run !== N.run) return
        setStatus("")
        const { samples, sampleRate } = await speak(passage.text, settings.voice)
        clip = toWav(trimSilence(samples, sampleRate), sampleRate, passage.pause)
        putClip(key, clip.blob, clip.dur)
        failures = 0
        N.warm = true
      } catch (error) {
        if (run !== N.run) return
        console.warn("The voice failed:", error)
        // A passage it can't say is skipped; when nothing works, stop instead of racing through the book.
        if (++failures >= 3 || !reachedReady(error)) return giveUp()
        clip = { blob: null, dur: 0.5 }
      }
    }
    if (run !== N.run) return
    N.clips.set(i, { url: clip.blob ? URL.createObjectURL(clip.blob) : "", dur: clip.dur, blob: clip.blob })
    arrived?.()
    preload()
  }
}
/** False when the voice itself never started (no internet for the download, not enough memory). */
const reachedReady = () => N.status !== "waking"

function giveUp() {
  const downloading = N.status === "waking"
  stop()
  sleep() // the next try gets a fresh one
  N.warm = false
  toast(downloading ? "Couldn't start the voice. Check your internet connection and try again." : "The voice stopped working. Try again, or pick Processor under Runs On.", { timeout: 6000 })
}

/** Forgets audio that is no longer near the listener. */
function prune() {
  for (const [i, c] of N.clips) {
    if (i >= N.at - KEEP && i <= N.at + 1000) continue
    if (c.url) URL.revokeObjectURL(c.url)
    N.clips.delete(i)
  }
}

function newRun() {
  N.run++
  for (const c of N.clips.values()) if (c.url) URL.revokeObjectURL(c.url)
  N.clips.clear()
  silence()
  wakeMaker?.()
  arrived?.()
  return N.run
}

// ---------------------------------------------------------------------------
// Playing
// ---------------------------------------------------------------------------

function silence() {
  for (const el of audios) {
    el.pause()
    el.removeAttribute("src")
    el.dataset.i = ""
  }
}

function load(el, i) {
  el.src = N.clips.get(i).url
  el.dataset.i = i
  el.volume = settings.voiceVolume
  el.defaultPlaybackRate = el.playbackRate = settings.speed
}

function preload() {
  const i = N.at + 1
  if (N.clips.get(i)?.url && other().dataset.i !== String(i) && now.dataset.i === String(N.at)) load(other(), i)
}

/** Reads passage `i`. `jump` brings the page along even if the reader is looking somewhere else. */
async function read(i, { jump = false } = {}) {
  const turn = ++N.turn
  N.at = i
  if (jump) N.along = true
  prune()
  wakeMaker?.()
  now.pause()
  follow()
  rememberSpot()
  while (!N.clips.has(i)) {
    showControls() // says it is making the passage
    await new Promise((r) => (arrived = r))
    if (turn !== N.turn || !N.on) return
  }
  showControls()
  if (!N.playing) {
    if (now.dataset.i === String(i)) now.currentTime = 0
    return
  }
  const clip = N.clips.get(i)
  if (!clip.url) {
    setTimeout(() => turn === N.turn && N.playing && next(), clip.dur * 1000)
    return
  }
  if (other().dataset.i === String(i)) now = other()
  else load(now, i)
  now.currentTime = 0
  start()
  preload()
}

function start() {
  now.play().catch((error) => {
    if (error.name !== "NotAllowedError") return // a newer passage took over
    pause()
    toast("Press play to start listening.")
  })
}

function next() {
  if (N.at + 1 < N.list.length) return read(N.at + 1)
  stop()
  toast("The End")
}

/** Whether the audio element holds the passage being read, not the one before it. */
const isLoaded = () => now.dataset.i === String(N.at)

/** Steps a passage back or on. */
export function step(dir) {
  if (!N.on) return
  // Back first returns to the start of a passage that is well under way, as music players do.
  const i = dir < 0 && isLoaded() && now.currentTime > 2 ? N.at : N.at + dir
  if (i >= 0 && i < N.list.length) read(i, { jump: true })
}

export function pause() {
  N.playing = false
  now.pause()
  ambience.duck(false)
  showControls()
}

function resume() {
  N.playing = true
  ambience.duck(true)
  showControls()
  if (isLoaded() && !now.ended) start()
  else read(N.at)
}

for (const el of audios) {
  el.addEventListener("ended", () => el === now && N.playing && next())
  el.addEventListener("timeupdate", () => {
    if (el === now && N.spot?.then !== undefined && heard() > N.spot.share && N.page !== N.spot.then) goAlong(N.spot.then)
  })
}

/** How much of the passage has been spoken (0..1), leaving out the pause after it. */
const heard = () => (isLoaded() && now.duration ? now.currentTime / Math.max(0.1, now.duration - N.list[N.at].pause) : 0)

// ---------------------------------------------------------------------------
// The book follows the voice
// ---------------------------------------------------------------------------

function goAlong(page) {
  N.page = page
  if (N.along) reader.showPageOf(page)
  paint()
}

function follow() {
  const p = N.list[N.at]
  N.spot = reader.spotOf(p.block, p.start, p.end)
  goAlong(N.spot.page)
}

/** Marks the passage wherever its block is on the page. Uses CSS highlights, so the HTML (and the page layout) stays as it is. */
function paint() {
  if (!globalThis.Highlight) return
  const p = N.on && N.list[N.at]
  if (!p) return CSS.highlights.delete("voice")
  const ranges = [...$("book").querySelectorAll(`[data-b="${p.block}"]`)].map((el) => rangeIn(el, p.start, p.end)).filter(Boolean)
  CSS.highlights.set("voice", new Highlight(...ranges))
}

/** The passage printed at a point on the screen, or -1. */
function passageAt(x, y) {
  const inside = (r, slack = 0) => x >= r.left && x <= r.right && y >= r.top - slack && y <= r.bottom + slack
  for (const el of $("book").querySelectorAll(":scope > .pg [data-b]")) {
    if (!inside(el.closest(".pg-clip").getBoundingClientRect()) || !inside(el.getBoundingClientRect(), 4)) continue
    const block = Number(el.dataset.b)
    const i = N.list.findIndex((p) => p.block === block && [...rangeIn(el, p.start, p.end).getClientRects()].some((r) => inside(r, 4)))
    if (i >= 0) return i
  }
  return -1
}

/** Where to start: the passage last heard if it is on this page, else the first one that starts here. */
function startingPassage() {
  const page = reader.facing()
  const saved = progressOf(reader.state.story.id)?.listen
  const last = saved ? N.list.findIndex((p) => p.block === saved.block && p.start === saved.start) : -1
  if (last >= 0 && reader.spotOf(N.list[last].block, N.list[last].start, N.list[last].end).page === page) return last
  const top = reader.topBlock()
  if (top < 0) return 0 // on the covers
  for (let i = N.list.findIndex((p) => p.block >= top); i >= 0 && i < N.list.length; i++) {
    if (reader.spotOf(N.list[i].block, N.list[i].start, N.list[i].end).page >= page) return i
  }
  return 0
}

function rememberSpot() {
  const { block, start } = N.list[N.at]
  saveProgress(reader.state.story.id, { listen: { block, start } })
}

/** Called by the reader. */
export const voiceHooks = {
  /** Pages were drawn again. Turning away by hand lets go of the voice; coming back to its page picks it up. */
  rendered() {
    if (!N.on) return
    N.along = reader.facing() === N.page
    paint()
    showControls()
  },
  /** The text was laid out again: returns the page to show if the book is following the voice. */
  relaid() {
    if (!N.on) return null
    const p = N.list[N.at]
    N.spot = reader.spotOf(p.block, p.start, p.end)
    N.page = N.spot.then !== undefined && heard() > N.spot.share ? N.spot.then : N.spot.page
    return N.along ? N.page : null
  },
  /** A click on the book: true if it picked a passage to read. */
  clicked(e) {
    if (!N.on) return false
    const i = passageAt(e.clientX, e.clientY)
    if (i < 0) return false
    N.playing = true
    ambience.duck(true)
    read(i, { jump: true })
    return true
  },
  key(k) {
    if (k === "l" || k === "L") toggleListening()
    else if (N.on && k === ",") step(-1)
    else if (N.on && k === ".") step(1)
    else return false
    return true
  },
  closed() {
    stop()
    N.list = []
  },
}

// ---------------------------------------------------------------------------
// Starting and stopping
// ---------------------------------------------------------------------------

let napTimer = 0

async function begin() {
  const { story, book, laidOut } = reader.state
  if (!story || !laidOut) return
  clearTimeout(napTimer)
  closeVoicePanel()
  clipBytes() // clears out old audio if there is too much
  if (!N.list.length) N.list = passagesOf(book.blocks)
  if (!N.list.length) return toast("There is nothing to read aloud here.")
  N.have = await isDownloaded(settings.engine)
  if (!reader.isOpen() || reader.state.book !== book || N.on) return // closed, or pressed twice
  const run = newRun()
  N.on = true
  N.playing = true
  ambience.duck(true)
  mediaKeys()
  read(startingPassage(), { jump: true })
  makeAhead(run)
  if (!settings.listenTip) {
    save({ listenTip: true })
    toast("Click any sentence to listen from there.", { timeout: 5000 })
  }
}

export function stop() {
  clearTimeout(napTimer)
  napTimer = setTimeout(() => {
    sleep()
    N.warm = false
  }, NAP)
  if (!N.on) return
  N.on = N.playing = false
  N.turn++
  newRun()
  N.status = ""
  paint()
  ambience.duck(false)
  showControls()
  if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "none"
}

/** The Listen button and L: start, pause, go on. The first time, it offers the download instead. */
export async function toggleListening() {
  if (N.on) return N.playing ? pause() : resume()
  await chooseEngine()
  const have = await isDownloaded(settings.engine)
  if (!reader.isOpen() || N.on) return
  if (have) begin()
  else toggleVoicePanel(true)
}

async function chooseEngine() {
  const gpu = await hasGpu()
  if (!settings.engine || (settings.engine === "webgpu" && !gpu)) save({ engine: gpu ? "webgpu" : "wasm" })
}

/** Play, pause and skip from the keyboard's media keys or a headset. */
function mediaKeys() {
  if (!("mediaSession" in navigator)) return
  const { title, author } = reader.state.story
  navigator.mediaSession.metadata = new MediaMetadata({ title, artist: author, album: "Midnight Chronicles" })
  const on = { play: resume, pause, previoustrack: () => step(-1), nexttrack: () => step(1) }
  for (const [action, fn] of Object.entries(on)) navigator.mediaSession.setActionHandler(action, () => N.on && fn())
}

// ---------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------

let downloaded = 0

const orb = createOrb($("voiceOrb"), () => {
  const waiting = !isLoaded()
  return { on: N.on, playing: N.playing, waiting, blob: waiting ? null : N.clips.get(N.at)?.blob, time: now.currentTime }
})
export const orbVoice = orb.voice

function setStatus(status) {
  if (N.status === status) return
  N.status = status
  downloaded = 0
  showControls()
}

function statusText() {
  if (!N.on || N.clips.has(N.at)) return ""
  if (N.status !== "waking") return N.warm ? "Making the next sentence…" : "Warming up the voice…"
  return !N.have && downloaded > 0 && downloaded < 1 ? `Downloading the voice… ${Math.round(downloaded * 100)}%` : "Waking the voice…"
}

function showControls() {
  $("reader").classList.toggle("listening", N.on)
  $("lBar").hidden = !N.on
  $("lPlay").innerHTML = icon(N.playing ? "pause" : "play")
  $("lPlay").title = N.playing ? "Pause (L)" : "Play (L)"
  $("lPlay").setAttribute("aria-label", N.playing ? "Pause" : "Play")
  $("rListen").setAttribute("aria-pressed", String(N.on))
  $("rListen").title = N.on ? (N.playing ? "Pause (L)" : "Go On Listening (L)") : "Listen (L)"
  $("lSpeed").textContent = `${settings.speed}×`
  $("lFind").hidden = !N.on || N.along
  const text = statusText()
  if ($("lStatus").textContent !== text) $("lStatus").textContent = text
  orb.update()
  if (N.on && "mediaSession" in navigator) navigator.mediaSession.playbackState = N.playing ? "playing" : "paused"
}

function setSpeed(speed) {
  save({ speed })
  for (const el of audios) el.defaultPlaybackRate = el.playbackRate = speed
  $("voiceSpeed").value = speed
  showControls()
}

/** A new voice starts again from the passage being read. */
function changeVoice(voice) {
  save({ voice })
  if (!N.on) return
  const run = newRun()
  read(N.at)
  makeAhead(run)
}

/** Moving the voice to the other engine: goes on by itself only if that one is already downloaded. */
async function changeEngine(engine) {
  const wasPlaying = N.playing
  stop()
  sleep()
  N.warm = false
  save({ engine })
  if (wasPlaying && (await isDownloaded(engine))) await begin()
  else fillPanel()
}

const size = (bytes) => (bytes < 1e9 ? `${Math.round(bytes / 1e6)} MB` : `${(bytes / 1e9).toFixed(1)} GB`)

async function fillPanel() {
  await chooseEngine()
  const { name, mb } = ENGINES[settings.engine]
  const have = await isDownloaded(settings.engine)
  $("voiceEngine").value = settings.engine
  $("voiceEngine").querySelector('[value="webgpu"]').disabled = !(await hasGpu())
  $("voiceStart").hidden = N.on
  $("voiceStart").querySelector("span").textContent = have ? "Listen" : `Download And Listen (${mb} MB)`
  $("voiceNote").textContent = [
    have ? "" : `The voice is downloaded once, from Hugging Face. Your stories never leave your device.`,
    name === "Processor" ? "The processor is slow, so the voice may stop to catch up." : "",
  ].join(" ").trim()
  const bytes = await clipBytes()
  $("voiceSaved").hidden = bytes < 5e5
  $("voiceSaved").querySelector("span").textContent = `Saved Audio: ${size(bytes)}`
}

export function toggleVoicePanel(force) {
  const panel = $("voicePanel")
  if (!(force ?? panel.hidden)) return closeVoicePanel()
  if (!panel.hidden) return
  panel.hidden = false
  $("lVoice").setAttribute("aria-expanded", "true")
  ambience.togglePanel(false)
  fillPanel()
}

export function initListening() {
  const groups = new Map()
  for (const v of VOICES) {
    const label = v[4] ? "Top Voices" : `${v[2]} ${v[3]}`
    groups.set(label, [...(groups.get(label) || []), v])
  }
  $("voiceName").append(
    ...[...groups].map(([label, voices]) => {
      const group = document.createElement("optgroup")
      group.label = label
      group.append(...voices.map(([id, name, , , emoji, goodAt]) => new Option(emoji ? `${emoji} ${name} · ${goodAt}` : name, id)))
      return group
    }),
  )
  if (!VOICES.some(([id]) => id === settings.voice)) save({ voice: DEFAULT_VOICE })
  $("voiceName").value = settings.voice
  $("voiceEngine").append(...Object.entries(ENGINES).map(([id, e]) => new Option(`${e.name} · ${e.mb} MB`, id)))
  $("voiceSpeed").append(...SPEEDS.map((s) => new Option(`${s}×`, s)))
  $("voiceSpeed").value = settings.speed
  $("voiceVolume").value = settings.voiceVolume
  $("rListen").addEventListener("click", toggleListening)
  $("lPlay").addEventListener("click", toggleListening)
  $("lBack").addEventListener("click", () => step(-1))
  $("lNext").addEventListener("click", () => step(1))
  $("lStop").addEventListener("click", stop)
  $("lFind").addEventListener("click", () => {
    N.along = true
    goAlong(N.page)
    showControls()
  })
  $("lSpeed").addEventListener("click", () => setSpeed(SPEEDS[(SPEEDS.indexOf(settings.speed) + 1) % SPEEDS.length]))
  $("lVoice").addEventListener("click", () => toggleVoicePanel())
  $("voiceStart").addEventListener("click", begin)
  $("voiceName").addEventListener("change", (e) => changeVoice(e.target.value))
  $("voiceEngine").addEventListener("change", (e) => changeEngine(e.target.value))
  $("voiceSpeed").addEventListener("change", (e) => setSpeed(Number(e.target.value)))
  $("voiceVolume").addEventListener("input", (e) => {
    save({ voiceVolume: Number(e.target.value) })
    for (const el of audios) el.volume = settings.voiceVolume
  })
  $("voiceClear").addEventListener("click", async () => {
    await clearClips()
    fillPanel()
  })
  setTtsEvents({
    onProgress(loaded, total) {
      downloaded = total ? loaded / total : 0
      showControls()
    },
    onInfo: (message) => toast(message, { timeout: 6000 }),
  })
  reader.setVoice(voiceHooks)
  showControls()
}
