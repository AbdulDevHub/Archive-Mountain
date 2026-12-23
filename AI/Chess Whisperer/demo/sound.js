// Summit sounds, made in the browser so there are no audio files to load.
let ctx = null, out = null, echo = null, breeze = null, on = true;
try { on = localStorage.getItem("chess-sound") !== "off"; } catch {}

export const isOn = () => on;
export function toggle() {
  on = !on;
  try { localStorage.setItem("chess-sound", on ? "on" : "off"); } catch {}
  if (out) out.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.05);
  return on;
}
/** Browsers only allow sound after a click, so the first click calls this. */
export function wake() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.gain.value = on ? 0.9 : 0;
      const squash = ctx.createDynamicsCompressor();
      out.connect(squash).connect(ctx.destination);
      // Big hits come back once or twice from the mountains
      echo = ctx.createDelay(1);
      echo.delayTime.value = 0.42;
      const [again, dull, level] = [ctx.createGain(), ctx.createBiquadFilter(), ctx.createGain()];
      again.gain.value = 0.38; dull.type = "lowpass"; dull.frequency.value = 900; level.gain.value = 0.4;
      echo.connect(dull).connect(again).connect(echo);
      dull.connect(level).connect(out);
      wind();
    }
    ctx.resume();
  } catch {}
}

let hiss = null;
function noiseBuffer() {
  if (hiss) return hiss;
  hiss = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return hiss;
}
function wind() {
  const [src, filter, vol, slow, depth] = [ctx.createBufferSource(), ctx.createBiquadFilter(), ctx.createGain(), ctx.createOscillator(), ctx.createGain()];
  src.buffer = noiseBuffer(); src.loop = true;
  filter.type = "bandpass"; filter.frequency.value = 420; filter.Q.value = 0.7;
  slow.frequency.value = 0.11; depth.gain.value = 190; slow.connect(depth).connect(filter.frequency);
  vol.gain.value = 0.035;
  src.connect(filter).connect(vol).connect(out);
  src.start(); slow.start();
  breeze = vol;
}
/** Silences everything when the 3D view, and the sound button with it, is gone */
export const sleep = () => { ctx?.suspend().catch(() => {}); };
/** The wind drops while two pieces fight */
export const hush = (quiet) => breeze?.gain.setTargetAtTime(quiet ? 0.008 : 0.035, ctx.currentTime, 0.25);

const ready = () => on && ctx && ctx.state !== "closed";
function noise({ at = 0, time = 0.1, freq = 2000, to = freq, q = 0.8, gain = 0.2, attack = 0.004, type = "bandpass", far = false }) {
  if (!ready()) return;
  const t = ctx.currentTime + at, [src, filter, vol] = [ctx.createBufferSource(), ctx.createBiquadFilter(), ctx.createGain()];
  src.buffer = noiseBuffer();
  filter.type = type; filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, t); filter.frequency.exponentialRampToValueAtTime(to, t + time);
  vol.gain.setValueAtTime(0.0001, t); vol.gain.exponentialRampToValueAtTime(gain, t + attack); vol.gain.exponentialRampToValueAtTime(0.0001, t + time);
  src.connect(filter).connect(vol).connect(out);
  if (far) vol.connect(echo);
  src.start(t, Math.random() * 2); src.stop(t + time + 0.05);
}
function tone({ at = 0, time = 0.3, freq = 200, to = freq, gain = 0.2, attack = 0.008, type = "sine", far = false }) {
  if (!ready()) return;
  const t = ctx.currentTime + at, [o, vol] = [ctx.createOscillator(), ctx.createGain()];
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + time);
  vol.gain.setValueAtTime(0.0001, t); vol.gain.exponentialRampToValueAtTime(gain, t + attack); vol.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(vol).connect(out);
  if (far) vol.connect(echo);
  o.start(t); o.stop(t + time + 0.05);
}

const wobble = (x, by = 0.12) => x * (1 + (Math.random() - 0.5) * by * 2);
export const tap = (hard = 1) => { noise({ time: 0.05, freq: wobble(1700), q: 1.6, gain: 0.3 * hard }); tone({ time: 0.09, freq: wobble(210), to: 120, gain: 0.3 * hard }); };
export const scratch = (at = 0) => { for (let i = 0; i < 4; i++) noise({ at: at + i * 0.085, time: 0.07, freq: wobble(3600), to: wobble(4600), q: 2.4, gain: 0.045, attack: 0.02 }); };
export const rise = () => { noise({ time: 0.6, freq: 500, to: 2400, q: 1.5, gain: 0.05, attack: 0.25 }); [523, 659, 784].forEach((f, i) => tone({ at: i * 0.09, time: 0.7, freq: f, gain: 0.035, attack: 0.05 })); };
export const scrape = () => noise({ time: 0.32, freq: 340, to: 700, q: 1.2, gain: 0.22, attack: 0.12 });
export const leap = () => { noise({ time: 0.55, freq: 300, to: 1700, q: 1.1, gain: 0.22, attack: 0.16 }); tone({ time: 0.12, freq: 140, to: 70, gain: 0.35 }); };
export const fall = (time) => noise({ time, freq: 1900, to: 260, q: 1.3, gain: 0.26, attack: time * 0.75 });
export const charge = (time) => { tone({ time, freq: 110, to: 660, gain: 0.1, attack: time * 0.9, type: "sawtooth" }); tone({ time, freq: 220, to: 1330, gain: 0.05, attack: time * 0.9 }); noise({ time, freq: 900, to: 5200, q: 3, gain: 0.06, attack: time * 0.9 }); };
export const beam = (time) => { tone({ time, freq: 330, to: 290, gain: 0.12, type: "sawtooth", far: true }); tone({ time, freq: 663, to: 588, gain: 0.07, type: "square" }); tone({ time, freq: 82, to: 60, gain: 0.35 }); noise({ time, freq: 3200, to: 1800, q: 0.7, gain: 0.12 }); };
export function smash(power = 1) {
  tone({ time: 0.75, freq: 130, to: 32, gain: 0.85 * power, attack: 0.003, far: true });
  noise({ time: 0.3, freq: 2600, to: 300, q: 0.5, gain: 0.75 * power, attack: 0.002, far: true });
  noise({ time: 0.05, freq: 5200, q: 0.8, gain: 0.35 * power, attack: 0.001 });
  for (let i = 0; i < 13 * power; i++) rattle(0.16 + Math.random() ** 1.6 * 1.3, 0.5);
}
export const rattle = (at = 0, hard = 1) => noise({ at, time: 0.035 + Math.random() * 0.04, freq: 900 + Math.random() * 2600, q: 5, gain: (0.05 + Math.random() * 0.14) * hard });
export const rumble = (time) => { noise({ time, freq: 90, to: 260, q: 0.6, gain: 0.7, attack: time * 0.8, type: "lowpass" }); tone({ time, freq: 48, to: 74, gain: 0.35, attack: time * 0.7 }); };
export const sweep = (time) => { noise({ time, freq: 700, to: 3600, q: 2.2, gain: 0.14, attack: time * 0.6 }); [392, 494, 587, 784, 988].forEach((f, i) => tone({ at: i * time * 0.17, time: 0.5, freq: f, gain: 0.05, type: "triangle", far: true })); };
export const spin = (time) => { tone({ time, freq: 90, to: 520, gain: 0.09, attack: time * 0.7, type: "sawtooth" }); noise({ time, freq: 700, to: 4200, q: 3.5, gain: 0.16, attack: time * 0.85 }); };
export const dread = (time) => { for (let i = 0; i < 3; i++) tone({ at: i * time * 0.36, time: 0.28, freq: 62, to: 44, gain: 0.5, attack: 0.01 }); tone({ time, freq: 98, to: 92, gain: 0.1, attack: time * 0.8, type: "sawtooth" }); };
export const mate = () => [196, 294, 392, 494].forEach((f, i) => tone({ at: 0.5 + i * 0.05, time: 2.2, freq: f, gain: 0.07, attack: 0.03, type: "triangle", far: true }));
/** One bright note when the model guessed your move, a dull one when it didn't */
export const guess = (right) => (right ? [659, 988].forEach((f, i) => tone({ at: i * 0.09, time: 0.4, freq: f, gain: 0.05, type: "triangle" })) : tone({ time: 0.25, freq: 262, to: 233, gain: 0.05, type: "triangle" }));
