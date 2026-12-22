/** Small wooden and bell sounds, made on the spot instead of loaded */
import { store } from "./store.js"

let context
let on = store.get("sound") !== false

export const soundOn = () => on
export function toggleSound() {
  on = !on
  store.set("sound", on)
  return on
}

function ready() {
  if (!on) return null
  context ??= new AudioContext()
  if (context.state === "suspended") context.resume()
  return context
}

function clack(at, loudness) {
  const length = Math.floor(context.sampleRate * 0.04)
  const buffer = context.createBuffer(1, length, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 6
  const source = new AudioBufferSourceNode(context, { buffer })
  const filter = new BiquadFilterNode(context, { type: "bandpass", frequency: 900 + Math.random() * 1800, Q: 2.5 })
  source.connect(filter).connect(new GainNode(context, { gain: loudness })).connect(context.destination)
  source.start(at)
}

function tone(frequency, delay, length, loudness) {
  const at = context.currentTime + delay
  const wave = new OscillatorNode(context, { type: "triangle", frequency })
  const gain = new GainNode(context, { gain: 0 })
  gain.gain.setValueAtTime(loudness, at)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  wave.connect(gain).connect(context.destination)
  wave.start(at)
  wave.stop(at + length)
}

export const play = {
  shake() {
    if (ready()) for (let i = 0; i < 46; i++) clack(context.currentTime + (i / 46) ** 1.4 * 1.25, 0.9 * (1 - i / 60))
  },
  pick(step) {
    if (ready()) tone(330 * 2 ** (Math.min(step, 9) / 12), 0, 0.09, 0.07)
  },
  good(points) {
    if (ready()) for (let i = 0; i <= Math.min(points, 4); i++) tone(523 * [1, 1.25, 1.5, 2, 2.5][i], i * 0.07, 0.22, 0.09)
  },
  bad() {
    if (ready()) tone(150, 0, 0.16, 0.12)
  },
  end() {
    if (ready()) [784, 659, 523].forEach((f, i) => tone(f, i * 0.16, 0.45, 0.09))
  },
}
