import { ease, loop, mix, shader } from "./helpers.js"

const COLORS = ["#6a4be0", "#f4603e", "#ffc233", "#1f9e85", "#ee6ba8", "#3b8bea"]
const NAMES = ["Gem", "Pill", "Ball", "Ring", "Cube"]
/** Where each toy floats: sideways and up from -1 to 1, then its pitch */
const TOYS = [
  { x: 0.02, y: -0.12, r: 1.02, pitch: 262 },
  { x: -0.68, y: 0.44, r: 0.74, pitch: 330 },
  { x: 0.66, y: 0.5, r: 0.56, pitch: 392 },
  { x: -0.62, y: -0.52, r: 0.72, pitch: 294 },
  { x: 0.7, y: -0.46, r: 0.72, pitch: 220 },
]

const SCENE = `
uniform vec3 uPlaces[5];
uniform vec3 uColors[5];
uniform mat3 uTurns[5];
uniform float uReach[5];
uniform float uScale;
float shape(int k, vec3 p) {
  if (k == 0) {
    vec3 q = abs(p);
    float top = dot(q, normalize(vec3(1.0, 1.15, 1.0))) - 0.62;
    float belt = max(max(q.x, q.z), (q.x + q.z) * 0.7071) - 0.72;
    return max(top, max(belt, q.y - 0.66)) - 0.03;
  }
  if (k == 1) { p.x -= clamp(p.x, -0.36, 0.36); return length(p) - 0.27; }
  if (k == 2) return length(p) - 0.5;
  if (k == 3) return length(vec2(length(p.xy) - 0.46, p.z)) - 0.17;
  vec3 b = abs(p) - 0.32;
  return length(max(b, 0.0)) + min(max(b.x, max(b.y, b.z)), 0.0) - 0.09;
}
vec3 paint(int k, vec3 local, mat3 turn, vec3 color) {
  vec2 e = vec2(0.002, -0.002);
  vec3 n = normalize(e.xyy * shape(k, local + e.xyy) + e.yyx * shape(k, local + e.yyx) + e.yxy * shape(k, local + e.yxy) + e.xxx * shape(k, local + e.xxx));
  n = normalize(turn * n);
  vec3 light = normalize(vec3(-0.5, 0.8, 0.7));
  float day = max(dot(n, light), 0.0);
  float sky = 0.5 + 0.5 * n.y;
  vec3 bounce = reflect(vec3(0, 0, -1), n);
  float lamp = smoothstep(0.72, 0.8, dot(bounce, light)) * 0.75;
  float strip = smoothstep(0.5, 0.56, bounce.x) * smoothstep(0.86, 0.8, bounce.x) * 0.28;
  float edge = pow(1.0 - max(n.z, 0.0), 3.0);
  return color * (0.3 + 0.35 * sky + 0.6 * day) + lamp + strip + edge * mix(vec3(0.6, 0.75, 1.0), color, 0.4) * 0.45;
}
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - uSize) / uSize.y * 2.0;
  float nearest = -99.0;
  vec4 result = vec4(0);
  for (int k = 0; k < 5; k++) {
    vec3 place = uPlaces[k];
    vec2 flat_ = (p - place.xy) / uScale;
    float reach = uReach[k];
    if (dot(flat_, flat_) > reach * reach * 1.05) continue;
    vec3 at = vec3(flat_, 1.4);
    float d = 1.0, closest = 1.0;
    for (int i = 0; i < 48; i++) {
      d = shape(k, at * uTurns[k]);
      closest = min(closest, d);
      if (d < 0.001 || at.z < -1.4) break;
      at.z -= d * 0.92;
    }
    float soft = 2.0 / uSize.y * 2.0 / uScale;
    float cover = 1.0 - smoothstep(0.0, soft, closest - 0.001);
    if (cover <= 0.0) continue;
    vec3 color = paint(k, at * uTurns[k], uTurns[k], uColors[k]);
    float z = place.z + at.z;
    if (z > nearest || cover < 1.0) {
      if (result.a < 0.5 || z > nearest) { result = mix(result, vec4(color, 1.0), cover); nearest = z; }
    }
  }
  gl_FragColor = vec4(min(result.rgb, vec3(result.a)), result.a);
}`

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

/** Turn around x, then y, then z, in the column order WebGL wants */
function turnMatrix(x, y, z) {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)]
  return [c * e, a * f + b * d * e, b * f - a * d * e, -c * f, a * e - b * d * f, b * e + a * d * f, d, -b * c, a * c]
}

export default function mount(stage) {
  stage.innerHTML = `<h3 aria-hidden="true">Poke<br />Them</h3><canvas aria-hidden="true"></canvas>
    <div class="toys__buttons">${NAMES.map((name) => `<button type="button" aria-label="Poke the ${name.toLowerCase()}"></button>`).join("")}</div>
    <button type="button" class="exhibit__button toys__sound" aria-pressed="true">Sound On</button>`
  const canvas = stage.querySelector("canvas")
  const draw = shader(canvas, SCENE)
  if (!draw) return void (stage.innerHTML = '<p class="exhibit__sorry">This piece needs WebGL, which this browser has switched off.</p>')
  const buttons = [...stage.querySelectorAll(".toys__buttons button")]
  const sound = stage.querySelector(".toys__sound")
  const toys = TOYS.map((toy, i) => ({ ...toy, turn: i * 1.3, extra: 0, push: 0, colorAt: i, color: rgb(COLORS[i]) }))
  let audio
  let hasSound = true

  function knock(pitch) {
    if (!hasSound) return
    audio ??= new AudioContext()
    audio.resume()
    const now = audio.currentTime
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.frequency.setValueAtTime(pitch, now)
    tone.frequency.exponentialRampToValueAtTime(pitch / 2, now + 0.12)
    volume.gain.setValueAtTime(0.25, now)
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
    tone.connect(volume).connect(audio.destination)
    tone.start()
    tone.stop(now + 0.2)
  }
  buttons.forEach((button, i) =>
    button.addEventListener("click", () => {
      const toy = toys[i]
      toy.extra += Math.PI * 2
      toy.push = 1
      toy.colorAt = (toy.colorAt + 1) % COLORS.length
      knock(toy.pitch)
    }),
  )
  sound.addEventListener("click", () => {
    hasSound = !hasSound
    sound.setAttribute("aria-pressed", String(hasSound))
    sound.textContent = hasSound ? "Sound On" : "Sound Off"
  })

  const places = new Float32Array(15)
  const colors = new Float32Array(15)
  const turns = new Float32Array(45)
  const reach = new Float32Array([0.95, 0.68, 0.54, 0.68, 0.74])
  return loop((time, seconds) => {
    const wide = canvas.clientWidth / canvas.clientHeight
    const scale = Math.min(1.05, wide * 0.72)
    toys.forEach((toy, i) => {
      const before = toy.extra
      toy.extra = mix(toy.extra, 0, ease(3.2, seconds))
      toy.turn += before - toy.extra
      toy.push = mix(toy.push, 0, ease(5, seconds))
      rgb(COLORS[toy.colorAt]).forEach((c, n) => (toy.color[n] = mix(toy.color[n], c, ease(8, seconds))))
      const x = toy.x * 2 * wide * 0.92 + Math.sin(time * 0.5 + i * 2) * 0.05
      const y = toy.y * 1.9 + Math.sin(time * (0.6 + i * 0.09) + i) * 0.09
      places.set([x, y, i === 0 ? 0 : -0.8 - toy.push], i * 3)
      colors.set(toy.color, i * 3)
      turns.set(turnMatrix(0.45 + Math.sin(time * 0.4 + i) * 0.25, toy.turn + time * 0.25, 0.3 + i), i * 9)
      const size = (reach[i] * scale * 100) / 2
      buttons[i].style.cssText = `left: ${50 + (x / (2 * wide)) * 50}%; top: ${50 - (y / 2) * 50}%; width: ${size}cqh; height: ${size}cqh`
    })
    draw({ uTime: time, uScale: scale, uPlaces: places, uColors: colors, uTurns: turns, uReach: reach })
  })
}
