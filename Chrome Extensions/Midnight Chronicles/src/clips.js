// Saved audio: every spoken passage is kept as a small WAV, so listening again starts at once.
// It has its own database, so opening it never waits for another tab that uses the library's one.

const LIMIT = 1e9 // bytes kept; the oldest audio goes first
const TRIM_TO = 0.8 // share of the limit left after clearing out

let dbPromise = null
function open() {
  dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open("midnight-chronicles-audio", 1)
    req.onupgradeneeded = () => req.result.createObjectStore("clips", { keyPath: "key" }).createIndex("at", "at")
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

async function run(mode, fn, fallback) {
  try {
    const db = await open()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("clips", mode)
      const out = fn(tx.objectStore("clips"))
      tx.oncomplete = () => resolve(out instanceof IDBRequest ? out.result : out)
      tx.onerror = tx.onabort = () => reject(tx.error)
    })
  } catch (error) {
    console.warn("Saved audio unavailable:", error)
    return fallback
  }
}

export const getClip = (key) => run("readonly", (s) => s.get(key))
let unchecked = 0
export async function putClip(key, blob, dur) {
  await run("readwrite", (s) => s.put({ key, blob, dur, size: blob.size, at: Date.now() }))
  if ((unchecked += blob.size) < 5e7) return
  unchecked = 0
  await clipBytes() // keeps a long book within the limit
}
export const clearClips = () => run("readwrite", (s) => s.clear())

/** Bytes of saved audio. Deletes the oldest first when there is more than the limit. */
export async function clipBytes(limit = LIMIT) {
  const rows = await run("readonly", (s) => {
    const list = []
    s.index("at").openCursor().onsuccess = (e) => {
      const c = e.target.result
      if (!c) return
      list.push([c.primaryKey, c.value.size])
      c.continue()
    }
    return list
  }, [])
  let total = rows.reduce((n, r) => n + r[1], 0)
  if (total <= limit) return total
  const old = []
  for (const [key, size] of rows) {
    if (total <= limit * TRIM_TO) break
    old.push(key)
    total -= size
  }
  await run("readwrite", (s) => old.forEach((key) => s.delete(key)) || null)
  return total
}

/** Cuts the voice's own silence at both ends, keeping a little so soft consonants survive. */
export function trimSilence(samples, rate) {
  const loud = (v) => Math.abs(v) > 0.008
  const first = samples.findIndex(loud)
  if (first < 0) return samples.subarray(0, Math.round(rate * 0.1))
  return samples.subarray(Math.max(0, first - Math.round(0.04 * rate)), samples.findLastIndex(loud) + 1 + Math.round(0.06 * rate))
}

/** Samples (-1..1) as a 16-bit mono WAV, followed by `pause` seconds of silence. */
export function toWav(samples, rate, pause) {
  const total = samples.length + Math.round(pause * rate)
  const buffer = new ArrayBuffer(44 + total * 2)
  const dv = new DataView(buffer)
  const tag = (at, s) => [...s].forEach((c, i) => dv.setUint8(at + i, c.charCodeAt(0)))
  tag(0, "RIFF")
  dv.setUint32(4, 36 + total * 2, true)
  tag(8, "WAVEfmt ")
  dv.setUint32(16, 16, true)
  dv.setUint16(20, 1, true)
  dv.setUint16(22, 1, true)
  dv.setUint32(24, rate, true)
  dv.setUint32(28, rate * 2, true)
  dv.setUint16(32, 2, true)
  dv.setUint16(34, 16, true)
  tag(36, "data")
  dv.setUint32(40, total * 2, true)
  const pcm = new Int16Array(buffer, 44)
  for (let i = 0; i < samples.length; i++) pcm[i] = Math.max(-1, Math.min(1, samples[i])) * 32767
  return { blob: new Blob([buffer], { type: "audio/wav" }), dur: total / rate }
}
