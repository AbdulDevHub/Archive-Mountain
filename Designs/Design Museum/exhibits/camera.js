import { clamp, ease, loop, mix, shader } from "./helpers.js"

/** Each shot is a place to stand (turn, height, distance) and a place to look */
const SHOTS = [
  { name: "The Front", note: "A wide shot, a little from the side, so you see its shape first.", turn: 0.55, lift: 0.22, far: 6.3, look: [0, 0.05, 0] },
  { name: "The Lens", note: "Close and low. Only the glass matters here.", turn: -0.42, lift: 0.04, far: 4.3, look: [0, -0.05, 0.5] },
  { name: "The Top", note: "From above, with the lights on. One change of background wakes the page up.", turn: -0.5, lift: 0.98, far: 5.8, look: [0, 0.4, 0] },
]
const COLORS = [["Tomato", "#e8553a"], ["Pine", "#1f7a5c"], ["Sky", "#4f8fe8"]]

const SCENE = `
uniform vec3 uStand;
uniform vec3 uLook;
uniform vec3 uColor;
uniform vec2 uShift;
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float disc(vec2 across, float along, float r, float h, float soft) { vec2 d = vec2(length(across) - r, abs(along) - h) + soft; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - soft; }
vec2 pick(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
vec2 map(vec3 p) {
  vec2 hit = vec2(box(p, vec3(1.32, 0.76, 0.42), 0.16), 0.0);
  hit = pick(hit, vec2(box(p - vec3(0.0, 0.82, -0.02), vec3(0.42, 0.2, 0.32), 0.07), 1.0));
  vec3 l = p - vec3(0.0, -0.08, 0.0);
  hit = pick(hit, vec2(disc(l.xy, l.z - 0.5, 0.62, 0.13, 0.03), 5.0));
  float ridges = 0.012 * smoothstep(0.2, 0.8, sin(atan(l.y, l.x) * 44.0));
  hit = pick(hit, vec2(disc(l.xy, l.z - 0.72, 0.55 - ridges, 0.13, 0.02), 2.0));
  float barrel = disc(l.xy, l.z - 0.92, 0.49, 0.12, 0.03);
  barrel = max(barrel, 0.6 - length(l - vec3(0.0, 0.0, 1.46)));
  hit = pick(hit, vec2(barrel, length(l.xy) < 0.375 ? 3.0 : 2.0));
  hit = pick(hit, vec2(disc(p.xz - vec2(0.86, 0.02), p.y - 0.83, 0.15, 0.09, 0.03), 4.0));
  float teeth = 0.01 * smoothstep(0.0, 0.6, sin(atan(p.z, p.x + 0.84) * 26.0));
  hit = pick(hit, vec2(disc(p.xz - vec2(-0.84, 0.0), p.y - 0.82, 0.24 - teeth, 0.08, 0.02), 5.0));
  hit = pick(hit, vec2(box(p - vec3(0.93, 0.5, 0.41), vec3(0.2, 0.1, 0.04), 0.03), 6.0));
  hit = pick(hit, vec2(box(p - vec3(0.0, 0.83, 0.3), vec3(0.2, 0.09, 0.02), 0.02), 3.0));
  vec3 ringAt = vec3(abs(p.x) - 1.36, p.y - 0.42, p.z);
  hit = pick(hit, vec2(length(vec2(length(ringAt.xy) - 0.1, ringAt.z)) - 0.025, 5.0));
  return hit;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
/** A studio: a big lamp above, a strip on the left, a dim floor */
vec3 studio(vec3 d) {
  float top = smoothstep(0.55, 0.75, d.y) * smoothstep(0.9, 0.5, abs(d.x));
  float strip = smoothstep(0.62, 0.7, -d.x) * smoothstep(0.7, 0.4, abs(d.y));
  return vec3(0.09, 0.1, 0.13) + top * vec3(1.0, 0.96, 0.9) + strip * vec3(0.55, 0.65, 0.85) + max(d.y, 0.0) * 0.12;
}
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - uSize) / uSize.y - uShift;
  vec3 ahead = normalize(uLook - uStand);
  vec3 side = normalize(cross(ahead, vec3(0, 1, 0)));
  vec3 up = cross(side, ahead);
  vec3 go = normalize(ahead * 2.5 + side * p.x + up * p.y);
  float b = dot(uStand, go);
  float c = dot(uStand, uStand) - 3.2;
  float room = b * b - c;
  if (room < 0.0) { gl_FragColor = vec4(0); return; }
  float far = max(0.0, -b - sqrt(room)), last = -b + sqrt(room);
  float soft = 1.6 / uSize.y;
  float closest = 1.0;
  vec2 hit;
  for (int i = 0; i < 90; i++) {
    hit = map(uStand + go * far);
    closest = min(closest, hit.x / far * 2.5);
    if (hit.x < 0.0008 || far > last) break;
    far += hit.x * 0.85;
  }
  float cover = hit.x < 0.003 ? 1.0 : 1.0 - smoothstep(0.0, soft * 1.5, closest);
  if (cover < 0.01) { gl_FragColor = vec4(0); return; }
  vec3 at = uStand + go * far;
  vec2 e = vec2(0.0012, -0.0012);
  vec3 n = normalize(e.xyy * map(at + e.xyy).x + e.yyx * map(at + e.yyx).x + e.yxy * map(at + e.yxy).x + e.xxx * map(at + e.xxx).x);
  vec3 color = uColor;
  float shine = 0.12, m = hit.y;
  if (m < 0.5) {
    if (abs(at.y) < 0.46 && abs(at.z) > 0.3) n = normalize(n + (vec3(hash(floor(at.xy * 60.0)), hash(floor(at.yx * 60.0) + 4.0), 0.5) - 0.5) * 0.28);
    else { color = vec3(0.93, 0.89, 0.82); shine = 0.22; }
    if (abs(abs(at.y) - 0.46) < 0.012) color *= 0.35;
  } else if (m < 1.5) { color = vec3(0.93, 0.89, 0.82); shine = 0.22; }
  else if (m < 2.5) { color = vec3(0.07, 0.07, 0.085); shine = 0.3; }
  else if (m < 3.5) { color = vec3(0.015, 0.02, 0.05); shine = 0.9; }
  else if (m < 4.5) { color = vec3(0.92, 0.2, 0.13); shine = 0.3; }
  else if (m < 5.5) { color = vec3(0.55, 0.56, 0.6); shine = 0.65; }
  else { color = vec3(1.0, 0.93, 0.74); shine = 0.4; }
  vec3 bounce = reflect(go, n);
  float edge = pow(1.0 - max(dot(-go, n), 0.0), 4.0);
  float shade = clamp(map(at + n * 0.12).x / 0.12, 0.0, 1.0) * 0.5 + 0.5;
  vec3 light = normalize(vec3(-0.45, 0.85, 0.6));
  float day = max(dot(n, light), 0.0);
  float dark = 1.0, s = 0.05;
  for (int i = 0; i < 14; i++) { float d = map(at + light * s).x; dark = min(dark, 9.0 * d / s); s += clamp(d, 0.03, 0.2); }
  day *= clamp(dark, 0.0, 1.0);
  color *= vec3(0.3, 0.32, 0.38) * (0.6 + 0.4 * n.y) * shade + day * vec3(1.05, 1.0, 0.92) + 0.12;
  color += studio(bounce) * (shine + edge * 0.6) * shade * (m > 2.5 && m < 3.5 ? 0.75 : 1.0);
  if (m > 2.5 && m < 3.5) color += vec3(0.28, 0.1, 0.5) * pow(max(bounce.y * 0.5 + 0.5, 0.0), 3.0) * 0.45 + vec3(0.05, 0.25, 0.3) * max(-bounce.y, 0.0) * 0.6;
  color = pow(clamp(color, 0.0, 1.0), vec3(0.88));
  gl_FragColor = vec4(color * cover, cover);
}`

const rgb = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 1.5)

export default function mount(stage) {
  stage.innerHTML = `<canvas data-own-keys aria-label="A small film camera. Take it, then turn it with the arrow keys or by dragging."></canvas>
    <div class="camera__text" aria-live="polite"><h3></h3><p></p></div>
    <div class="exhibit__panel">
      <div class="dots" role="group" aria-label="Shots">${SHOTS.map((shot, i) => `<button type="button" data-shot="${i}" aria-label="${shot.name}">${i + 1}</button>`).join("")}</div>
      <div class="camera__colors" role="group" aria-label="Colour">${COLORS.map(([name, color], i) => `<button type="button" data-color="${i}" aria-label="${name}" title="${name}" style="--dot: ${color}"></button>`).join("")}</div>
      <button type="button" class="exhibit__button" data-take aria-pressed="false">Take The Camera</button>
    </div>`
  const canvas = stage.querySelector("canvas")
  const draw = shader(canvas, SCENE, 1.25)
  const title = stage.querySelector("h3")
  const note = stage.querySelector("p")
  if (!draw) return void (stage.innerHTML = '<p class="exhibit__sorry">This piece needs WebGL, which this browser has switched off.</p>')
  const take = stage.querySelector("[data-take]")
  const view = { ...SHOTS[0], look: [...SHOTS[0].look] }
  const hand = { turn: 0, lift: 0 }
  const color = rgb(COLORS[0][1])
  let shot = 0
  let colorAt = 0
  let isHeld = false
  let restUntil = 0

  const press = (selector, i) => stage.querySelectorAll(selector).forEach((button, n) => button.setAttribute("aria-pressed", String(n === i)))
  function hold(isTaken) {
    isHeld = isTaken
    if (isHeld) Object.assign(hand, { turn: view.turn, lift: view.lift })
    stage.classList.toggle("is-held", isHeld)
    take.setAttribute("aria-pressed", String(isHeld))
    take.textContent = isHeld ? "Give It Back" : "Take The Camera"
    if (isHeld) canvas.tabIndex = 0
    else canvas.removeAttribute("tabindex")
    title.textContent = isHeld ? "It Is Yours" : SHOTS[shot].name
    note.textContent = isHeld ? "Drag it, or use the arrow keys, to turn it around." : SHOTS[shot].note
  }
  function show(i) {
    shot = i
    press("[data-shot]", i)
    stage.classList.toggle("is-light", i === 2)
    hold(false)
  }
  stage.addEventListener("click", (e) => {
    const { shot: to, color: paint, take: isTake } = e.target.closest("button")?.dataset ?? {}
    if (to !== undefined) show(Number(to))
    if (paint !== undefined) press("[data-color]", (colorAt = Number(paint)))
    if (isTake === undefined) return
    hold(!isHeld)
    if (isHeld) canvas.focus({ preventScroll: true })
  })
  canvas.addEventListener("pointerdown", (e) => isHeld && canvas.setPointerCapture(e.pointerId))
  canvas.addEventListener("pointermove", (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    hand.turn -= e.movementX * 0.011
    hand.lift = clamp(hand.lift + e.movementY * 0.008, -0.9, 1.3)
  })
  canvas.addEventListener("keydown", (e) => {
    const by = { ArrowLeft: [0.25, 0], ArrowRight: [-0.25, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[e.key]
    if (!by) return
    e.preventDefault()
    hand.turn += by[0]
    hand.lift = clamp(hand.lift + by[1], -0.9, 1.3)
  })
  show(0)
  press("[data-color]", 0)

  const frames = loop((_, seconds) => {
    const goal = isHeld ? { ...hand, far: 6, look: [0, 0.05, 0] } : SHOTS[shot]
    const t = ease(isHeld ? 12 : 3, seconds)
    for (const key of ["turn", "lift", "far"]) view[key] = mix(view[key], goal[key], t)
    view.look = view.look.map((v, i) => mix(v, goal.look[i], t))
    rgb(COLORS[colorAt][1]).forEach((c, i) => (color[i] = mix(color[i], c, ease(7, seconds))))
    const isWide = canvas.clientWidth > canvas.clientHeight * 1.2
    const far = view.far * (isWide ? 1 : 1.45)
    const stand = [Math.sin(view.turn) * Math.cos(view.lift) * far, Math.sin(view.lift) * far, Math.cos(view.turn) * Math.cos(view.lift) * far]
    draw({ uStand: stand.map((v, i) => v + view.look[i] * 0.6), uLook: view.look, uColor: color, uShift: isWide ? [0.52, 0.12] : [0, 0.42] })
  })
  return {
    ...frames,
    /** One turn of the wheel is one shot. False at either end, so the walk goes on. */
    wheel(by) {
      if (isHeld) return true
      const now = performance.now()
      if (now < restUntil) return true
      const next = shot + Math.sign(by)
      if (next < 0 || next >= SHOTS.length) return false
      restUntil = now + 650
      show(next)
      return true
    },
  }
}
