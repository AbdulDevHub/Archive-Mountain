// Small sounds made in the browser, so there are no audio files to load.
let ctx = null;
let on = true;
try { on = localStorage.getItem("uno-sound") !== "off"; } catch {}

export const isOn = () => on;
export function toggle() {
  on = !on;
  try { localStorage.setItem("uno-sound", on ? "on" : "off"); } catch {}
  return on;
}
/** Browsers only allow sound after a click, so the first click calls this. */
export function wake() {
  try {
    ctx ??= new AudioContext();
    ctx.resume();
  } catch {}
}

function noise({ time = 0.08, freq = 2600, to = freq, q = 0.8, gain = 0.25, attack = 0.004 }) {
  if (!on || !ctx) return;
  const n = Math.ceil(ctx.sampleRate * time);
  const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
  const [src, filter, vol, t] = [ctx.createBufferSource(), ctx.createBiquadFilter(), ctx.createGain(), ctx.currentTime];
  src.buffer = buffer;
  filter.type = "bandpass";
  filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + time);
  vol.gain.setValueAtTime(0.0001, t);
  vol.gain.exponentialRampToValueAtTime(gain, t + attack);
  vol.gain.exponentialRampToValueAtTime(0.0001, t + time);
  src.connect(filter).connect(vol).connect(ctx.destination);
  src.start();
}
function note(freq, at = 0, time = 0.35, gain = 0.12) {
  if (!on || !ctx) return;
  const [o, vol, t] = [ctx.createOscillator(), ctx.createGain(), ctx.currentTime + at];
  o.type = "triangle";
  o.frequency.value = freq;
  vol.gain.setValueAtTime(0.0001, t);
  vol.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  vol.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(vol).connect(ctx.destination);
  o.start(t);
  o.stop(t + time);
}

export const card = () => noise({ time: 0.07, freq: 1900 + Math.random() * 700 });
export const spread = () => noise({ time: 1.1, freq: 180, to: 900, q: 0.6, gain: 0.3, attack: 0.18 });
export const crackle = () => noise({ time: 0.02 + Math.random() * 0.03, freq: 1200 + Math.random() * 2600, q: 2, gain: 0.03 + Math.random() * 0.05 });
export const turn = () => [587, 880].forEach((f, i) => note(f, i * 0.09, 0.3, 0.07));
export const uno = () => [523, 784].forEach((f, i) => note(f, i * 0.12));
export const caught = () => [330, 233].forEach((f, i) => note(f, i * 0.16));
export const win = () => [392, 523, 659, 784].forEach((f, i) => note(f, i * 0.13, 0.6));
export const lose = () => [392, 349, 294].forEach((f, i) => note(f, i * 0.18, 0.6));
