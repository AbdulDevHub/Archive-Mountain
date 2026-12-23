// Talks to the voice worker (voice/tts-worker.js, built from tools/voice-worker.js), which runs the
// Kokoro-82M voice model on this device. The model itself is data, downloaded once from Hugging Face
// and kept in the browser's cache; no story text ever leaves the computer.

const MODEL = "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/onnx/"

/** Where the voice can run. The small processor model is several times slower than the graphics one. */
export const ENGINES = {
  webgpu: { name: "Graphics Chip", mb: 326, file: "model.onnx" },
  wasm: { name: "Processor", mb: 92, file: "model_quantized.onnx" },
}

export const config = { worker: new URL("../voice/tts-worker.js", import.meta.url).href, fake: false } // tests swap these

let gpu = null
/** Whether this browser has a real graphics chip for the voice (not a software stand-in). */
export const hasGpu = () =>
  (gpu ||= (async () => {
    try {
      const adapter = await navigator.gpu?.requestAdapter()
      return !!adapter && !(adapter.info?.isFallbackAdapter ?? adapter.isFallbackAdapter)
    } catch {
      return false
    }
  })())

/** Whether an engine's model is already on this device. */
export async function isDownloaded(engine) {
  if (config.fake) return config.fake.downloaded
  try {
    return !!(await (await caches.open("transformers-cache")).match(MODEL + ENGINES[engine].file))
  } catch {
    return false
  }
}

let worker = null
let engine = ""
let ready = null
let settle = null
let seq = 0
const waiting = new Map()
const T = { onProgress: () => {}, onInfo: () => {} }
export const setTtsEvents = (events) => Object.assign(T, events)

/** Starts the worker and loads the model, downloading it the first time. */
export function wake(wanted) {
  if (ready && engine === wanted) return ready
  sleep()
  engine = wanted
  ready = new Promise((resolve, reject) => (settle = { resolve, reject }))
  ready.catch(() => {}) // callers handle it
  const mine = (worker = new Worker(config.worker, { type: "module" }))
  worker.onmessage = (e) => mine === worker && onMessage(e.data)
  worker.onerror = (e) => {
    e.preventDefault()
    if (mine === worker) sleep(new Error(e.message || "The voice couldn't start"))
  }
  worker.postMessage({ type: "init", device: wanted })
  return ready
}

/** Speaks one passage: resolves to { samples, sampleRate }. */
export async function speak(text, voice) {
  await ready
  if (!worker) throw new DOMException("The voice was stopped", "AbortError")
  const id = ++seq
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject })
    worker.postMessage({ type: "generate", id, text, voice })
  })
}

/** Stops the worker and frees its memory (about 1 GB while awake). */
export function sleep(reason = new DOMException("The voice was stopped", "AbortError")) {
  worker?.terminate()
  worker = null
  ready = null
  settle?.reject(reason)
  settle = null
  for (const w of waiting.values()) w.reject(reason)
  waiting.clear()
}

function onMessage(m) {
  if (m.type === "progress") T.onProgress(m.loaded, m.total)
  else if (m.type === "info") T.onInfo(m.message)
  else if (m.type === "ready") settle?.resolve(m)
  else {
    const w = waiting.get(m.id)
    waiting.delete(m.id)
    if (m.type === "audio") w?.resolve(m)
    else if (w) w.reject(new Error(m.message))
    else sleep(new Error(m.message))
  }
}
