// Book sound effects: a book sliding off the shelf, the cover opening, pages turning, the book
// closing. CC0 recordings in sounds/ (see sounds/CREDITS.md), played through Web Audio so they can
// overlap and vary a little in pitch. Toggle with the speaker button or S.
//
// Chrome only lets a page make sound after the first click or key press, so the audio context
// is created then; hovering a book before that is silent.

import { settings, save } from "./settings.js"

const SOUNDS = {
  slide: { files: ["sounds/slide.wav"], gain: 0.16 },
  turn: { files: ["sounds/turn-a.wav", "sounds/turn-b.wav"], gain: 0.5 },
  open: { files: ["sounds/open.wav"], gain: 0.55 },
  close: { files: ["sounds/close.wav"], gain: 0.42 },
}

let ctx = null
const buffers = new Map() // url → AudioBuffer | Promise
const lastPlayed = {}

export function initSfx() {
  const start = () => {
    if (ctx) return
    try {
      ctx = new AudioContext()
    } catch {
      return
    }
    for (const { files } of Object.values(SOUNDS)) files.forEach(load)
    removeEventListener("pointerdown", start, true)
    removeEventListener("keydown", start, true)
  }
  addEventListener("pointerdown", start, true)
  addEventListener("keydown", start, true)
}

function load(url) {
  if (buffers.has(url)) return
  const job = fetch(url)
    .then((r) => r.arrayBuffer())
    .then((data) => ctx.decodeAudioData(data))
    .then((buffer) => buffers.set(url, buffer))
    .catch(() => buffers.delete(url))
  buffers.set(url, job)
}

/** Plays a sound by name ("slide", "turn", "open", "close"), unless book sounds are off. */
export function play(name, { delay = 0 } = {}) {
  if (!settings.sfx || !ctx) return
  const sound = SOUNDS[name]
  const now = performance.now()
  if (now - (lastPlayed[name] || 0) < 70) return // a burst of hovers is one sound
  lastPlayed[name] = now
  if (ctx.state === "suspended") ctx.resume().catch(() => {})
  const buffer = buffers.get(sound.files[Math.floor(Math.random() * sound.files.length)])
  if (!(buffer instanceof AudioBuffer)) return
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.playbackRate.value = 0.93 + Math.random() * 0.14
  const gain = ctx.createGain()
  gain.gain.value = sound.gain * settings.sfxVolume
  src.connect(gain).connect(ctx.destination)
  src.start(ctx.currentTime + delay / 1000)
}

export function toggleSfx() {
  save({ sfx: !settings.sfx })
  return settings.sfx
}
