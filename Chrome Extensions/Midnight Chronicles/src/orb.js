// The voice orb: a small glowing ball in the corner that moves with the reading voice.
//
// The voice's loudness is measured from the saved WAV itself, a passage at a time, and looked up by
// the playing time. The <audio> elements are never routed through Web Audio, so the orb can't
// silence or delay the voice.

const RATE = 50 // loudness readings a second
const REST = 0.4 // seconds the orb keeps moving after the voice has gone quiet

/** Loudness (0..1) of a passage in three bands, RATE times a second: chest, vowels, consonants. */
export function measure(pcm, rate) {
  const step = Math.round(rate / RATE)
  const n = Math.ceil(pcm.length / step)
  const bands = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]
  const lowK = 1 - Math.exp((-2 * Math.PI * 300) / rate)
  const midK = 1 - Math.exp((-2 * Math.PI * 1800) / rate)
  let low = 0
  let mid = 0
  for (let i = 0; i < n; i++) {
    const end = Math.min(pcm.length, (i + 1) * step)
    let a = 0
    let b = 0
    let c = 0
    for (let j = i * step; j < end; j++) {
      const v = pcm[j] / 32768
      low += (v - low) * lowK
      mid += (v - mid) * midK
      a += low * low
      b += (mid - low) * (mid - low)
      c += (v - mid) * (v - mid)
    }
    bands[0][i] = Math.sqrt(a / step)
    bands[1][i] = Math.sqrt(b / step)
    bands[2][i] = Math.sqrt(c / step)
  }
  // Each band fills 0..1, so quiet voices move the orb as much as loud ones.
  for (const band of bands) {
    const peak = Math.max(0.004, ...band)
    for (let i = 0; i < n; i++) band[i] = Math.sqrt(band[i] / peak)
  }
  return bands
}

const VERT = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }`

const FRAG = `#version 300 es
precision highp float;
uniform float size, time, wake;
uniform vec3 voice;
out vec4 color;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

void main() {
  vec2 p = (gl_FragCoord.xy / size) * 2. - 1.;
  float loud = max(voice.x, voice.y);
  float edge = 0.6 + 0.07 * loud + (noise(normalize(p + 1e-4) * 1.6 + time * 0.7) - 0.5) * (0.02 + 0.16 * voice.y);
  float r = length(p), px = 2. / size;
  float ball = 1. - smoothstep(edge - px, edge + px, r);

  // The light inside: slow folds of sapphire, violet and rose.
  vec2 q = p / edge;
  float z = sqrt(max(0., 1. - dot(q, q)));
  vec2 w = q * (1.5 - 0.5 * z);
  w += 0.55 * vec2(noise(w * 1.7 + time * 0.31), noise(w * 1.7 - time * 0.27 + 7.)) - 0.27;
  float fold = noise(w * 2. + vec2(time * 0.2, -time * 0.16));
  vec3 c = mix(vec3(0.05, 0.09, 0.36), vec3(0.20, 0.36, 0.95), smoothstep(0.2, 0.75, fold));
  c = mix(c, vec3(0.62, 0.30, 0.95), smoothstep(0.35, 0.9, noise(w * 1.5 + 11. - time * 0.13)) * 0.8);
  c = mix(c, vec3(0.98, 0.50, 0.62), smoothstep(0.45, 0.95, noise(w * 1.3 + 23. + time * 0.1)) * (0.35 + 0.5 * voice.y));

  // The voice: three strands of light across the middle, one for each band.
  float ends = pow(max(0., 1. - q.x * q.x), 1.5);
  for (int i = 0; i < 3; i++) {
    float k = float(i), v = voice[i];
    float y = sin(q.x * (3.6 + k * 2.3) + time * (2.1 + k * 0.9) + k * 2.) * ends * (0.05 + 0.42 * v);
    float d = abs(q.y - y);
    vec3 strand = i == 0 ? vec3(1.0, 0.84, 0.52) : i == 1 ? vec3(1.0, 0.95, 0.9) : vec3(0.62, 0.85, 1.0);
    c += strand * (0.018 / (d + 0.022)) * ends * (0.35 + 0.65 * v);
  }

  c *= 0.62 + 0.5 * z;
  c += vec3(0.55, 0.65, 1.0) * pow(1. - z, 3.) * 0.55; // rim
  c += pow(max(0., 1. - length(q - vec2(-0.36, 0.46)) * 1.7), 3.) * 0.4; // shine
  c *= 0.55 + 0.45 * wake;

  float halo = exp(-max(0., r - edge) * (9. - 3.5 * loud)) * (0.16 + 0.4 * loud) * smoothstep(1., 0.78, r) * wake;
  color = vec4(c * ball + vec3(0.36, 0.42, 1.0) * halo * (1. - ball), ball + halo * (1. - ball) * 0.75);
  color.rgb = min(color.rgb, vec3(color.a)); // premultiplied
}`

function painter(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "low-power" })
  if (!gl) return null
  if (gl.isContextLost()) return undefined // tried again when the graphics chip is back
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (gl.isContextLost()) return undefined
    console.warn("Voice orb:", gl.getProgramInfoLog(program))
    return null
  }
  gl.useProgram(program)
  const at = Object.fromEntries(["size", "time", "wake", "voice"].map((name) => [name, gl.getUniformLocation(program, name)]))
  return (time, wake, voice) => {
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform1f(at.size, canvas.width)
    gl.uniform1f(at.time, time)
    gl.uniform1f(at.wake, wake)
    gl.uniform3fv(at.voice, voice)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

/**
 * `ask()` is called on every frame and answers { on, playing, waiting, blob, time }: whether listening is out,
 * whether it is playing, whether the next passage is still being made, and what is being heard, and where in it.
 */
export function createOrb(canvas, ask) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)")
  const voice = new Float32Array(3)
  let paint
  let frame = 0
  let last = 0
  let clock = 0
  let wake = 0
  let quiet = 0
  let heard = null // the blob `bands` belongs to
  let bands = null

  async function listenTo(blob) {
    heard = blob
    bands = null
    const buffer = await blob.arrayBuffer()
    if (heard === blob) bands = measure(new Int16Array(buffer, 44), new DataView(buffer).getUint32(24, true))
  }

  function tick(t) {
    const now = ask()
    const dt = Math.min(0.05, (t - (last || t)) / 1000)
    last = t
    if (now.blob && now.blob !== heard) listenTo(now.blob)
    const speaking = now.playing && !now.waiting && bands && now.blob === heard
    for (let i = 0; i < 3; i++) {
      // While a passage is being made the orb breathes slowly, so a wait doesn't look like a stop.
      const target = speaking ? bands[i][Math.floor(now.time * RATE)] || 0 : now.playing && now.waiting && !calm.matches ? 0.14 + 0.1 * Math.sin(clock * 2.2 + i) : 0
      voice[i] += (target - voice[i]) * (1 - Math.exp(-(target > voice[i] ? 26 : 9) * dt))
    }
    wake += ((now.playing ? 1 : 0) - wake) * (1 - Math.exp(-6 * dt))
    if (!calm.matches) clock += dt * (0.35 + 0.65 * wake + 0.9 * voice[1])
    const scale = Math.min(2, devicePixelRatio || 1)
    const size = Math.round(canvas.clientWidth * scale)
    if (size && canvas.width !== size) canvas.width = canvas.height = size
    // With Reduce Motion the orb holds its shape and only its light follows the voice.
    paint(clock, wake, calm.matches ? voice.map((v) => v * 0.3) : voice)
    quiet = now.playing ? 0 : quiet + dt
    frame = now.on && (now.playing || quiet < REST + 0.6) ? requestAnimationFrame(tick) : 0
  }

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault()
    cancelAnimationFrame(frame)
    frame = 0
    paint = undefined
  })
  canvas.addEventListener("webglcontextrestored", () => orb.update())

  const orb = {
    /** Call when listening starts, pauses or stops: shows or hides the orb and gets it moving. */
    update() {
      const { on } = ask()
      if (on && paint === undefined) paint = painter(canvas) // null without WebGL: no orb
      canvas.hidden = !on || !paint
      if (canvas.hidden || frame) return
      last = quiet = 0
      frame = requestAnimationFrame(tick)
    },
    voice,
  }
  return orb
}
