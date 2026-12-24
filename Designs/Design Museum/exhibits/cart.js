import { clamp, isStill, loop, shader } from "./helpers.js"

/** The camera the ball is drawn with. The page uses the same numbers to find the ball on screen. */
const TAN = 0.3153 // tan of half the field of view (35°)
const EYE = 4 // the camera sits on the z axis, looking at the origin
const CENTRE = [0, 0.22, 0]
const RADIUS = 0.62

// A pebbled ball: a sphere, cells of noise for the pebbles, three seams, a warm key light and a cool rim
const BALL = `
uniform float uTurn;
uniform float uTilt;
const float TAN = ${TAN};
const vec3 C = vec3(${CENTRE.join(", ")});
const float R = ${RADIUS};
vec3 hash3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453);
}
vec2 cells(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  float f1 = 8.0, f2 = 8.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(float(x), float(y), float(z));
    float d = length(g + hash3(i + g) - f);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return vec2(f1, f2);
}
float seam(vec3 q) {
  float curve = abs(length(vec2(abs(q.x) - 1.25, q.y)) - 0.95);
  return 1.0 - smoothstep(0.018, 0.034, min(min(abs(q.y), abs(q.z)), curve));
}
void main() {
  vec2 ndc = gl_FragCoord.xy / uSize * 2.0 - 1.0;
  vec3 ro = vec3(0.0, 0.0, ${EYE.toFixed(1)});
  vec3 rd = normalize(vec3(ndc.x * uSize.x / uSize.y * TAN, ndc.y * TAN, -1.0));
  vec3 oc = ro - C;
  float b = dot(oc, rd);
  float h = b * b - dot(oc, oc) + R * R;
  if (h <= 0.0) { gl_FragColor = vec4(0.0); return; }
  vec3 n = normalize(ro + rd * (-b - sqrt(h)) - C);
  float cy = cos(uTurn), sy = sin(uTurn), cx = cos(uTilt), sx = sin(uTilt);
  vec3 q = vec3(cy * n.x + sy * n.z, n.y, -sy * n.x + cy * n.z);
  q = vec3(q.x, cx * q.y - sx * q.z, sx * q.y + cx * q.z);
  vec2 f = cells(q * 24.0);
  float crease = smoothstep(0.0, 0.16, f.y - f.x);
  float s = seam(q);
  vec3 light = normalize(vec3(-0.55, 0.7, 0.6));
  float day = max(dot(n, light), 0.0);
  vec3 skin = mix(vec3(0.80, 0.36, 0.14), vec3(0.95, 0.53, 0.25), (1.0 - f.x) * 0.7) * mix(0.7, 1.0, crease);
  skin = mix(skin, vec3(0.08, 0.05, 0.04), s);
  vec3 col = skin * (0.2 + 0.95 * day);
  col += vec3(1.0, 0.86, 0.72) * pow(max(dot(n, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 36.0) * 0.22 * crease * (1.0 - s);
  float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
  col += vec3(0.45, 0.62, 1.0) * rim * 0.85 * smoothstep(-0.2, 0.7, n.x);
  float alpha = clamp(h / (R * 10.0 * TAN / uSize.y), 0.0, 1.0);
  gl_FragColor = vec4(col * alpha, alpha);
}`

/** Where a point of the scene lands on the canvas, in CSS pixels: what vector.project(camera) does in Three.js */
function project([x, y, z], width, height) {
  const depth = EYE - z
  const ndcX = x / (depth * TAN * (width / height))
  const ndcY = y / (depth * TAN)
  return { x: ((ndcX + 1) / 2) * width, y: ((1 - ndcY) / 2) * height, r: (RADIUS / (depth * TAN)) * (height / 2) }
}

export default function mount(stage) {
  stage.innerHTML = `<canvas aria-hidden="true"></canvas><div class="cart__still" aria-hidden="true" hidden></div>
    <header class="cart__bar"><span class="cart__brand">Slam</span>
      <button type="button" class="cart__icon" aria-label="Cart, empty">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.2l2.3 11.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L21 8H6.3" /><circle cx="9.5" cy="20" r="1.3" /><circle cx="17.5" cy="20" r="1.3" /></svg>
        <span class="cart__badge" hidden>0</span>
      </button>
    </header>
    <div class="exhibit__panel cart__panel">
      <p class="cart__name"><strong>Pebbled Game Ball</strong><span>$34</span></p>
      <button type="button" class="cart__add">Add To Cart</button>
      <button type="button" class="exhibit__button cart__sound" aria-pressed="true">Sound On</button>
    </div>
    <p class="cart__said" aria-live="polite"></p>`
  const canvas = stage.querySelector("canvas")
  const still = stage.querySelector(".cart__still")
  const icon = stage.querySelector(".cart__icon")
  const badge = stage.querySelector(".cart__badge")
  const said = stage.querySelector(".cart__said")
  const sound = stage.querySelector(".cart__sound")
  const draw = shader(canvas, BALL)
  let count = 0
  let audio
  let hasSound = true

  // No WebGL: a flat painted ball stands in, and the flight starts from its box instead
  if (!draw) still.hidden = false
  const ticker = loop((time) => draw?.({ uTurn: time * 0.45, uTilt: 0.38 }))

  /** Where the ball is on screen right now, relative to the frame */
  function start() {
    const frame = stage.getBoundingClientRect()
    if (!draw) {
      const box = still.getBoundingClientRect()
      return { x: box.left - frame.left + box.width / 2, y: box.top - frame.top + box.height / 2, r: box.width / 2 }
    }
    const box = canvas.getBoundingClientRect()
    const at = project(CENTRE, box.width, box.height)
    return { x: box.left - frame.left + at.x, y: box.top - frame.top + at.y, r: at.r }
  }

  // ---------- Sound, made in the browser ----------
  function whoosh() {
    const now = audio.currentTime
    const noise = audio.createBuffer(1, audio.sampleRate * 0.3, audio.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const source = audio.createBufferSource()
    const band = audio.createBiquadFilter()
    const volume = audio.createGain()
    source.buffer = noise
    band.type = "bandpass"
    band.Q.value = 1.4
    band.frequency.setValueAtTime(500, now)
    band.frequency.exponentialRampToValueAtTime(2400, now + 0.25)
    volume.gain.setValueAtTime(0.0001, now)
    volume.gain.exponentialRampToValueAtTime(0.18, now + 0.06)
    volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
    source.connect(band).connect(volume).connect(audio.destination)
    source.start(now)
  }

  function pop() {
    const now = audio.currentTime
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.type = "triangle"
    tone.frequency.setValueAtTime(420, now)
    tone.frequency.exponentialRampToValueAtTime(1250, now + 0.05)
    volume.gain.setValueAtTime(0.28, now)
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.14)
    tone.connect(volume).connect(audio.destination)
    tone.start(now)
    tone.stop(now + 0.15)
  }

  function play(effect) {
    if (!hasSound) return
    audio ??= new AudioContext()
    audio.resume()
    effect()
  }

  // ---------- The flight ----------
  function arrive() {
    count++
    badge.hidden = false
    badge.textContent = count
    icon.setAttribute("aria-label", `Cart, ${count} ${count === 1 ? "item" : "items"}`)
    said.textContent = `Added. ${count} in the cart.`
    icon.classList.remove("is-bumped")
    void icon.offsetWidth // restart the pulse when balls land close together
    icon.classList.add("is-bumped")
    play(pop)
  }

  function fly() {
    // Measured at click time, so a resized or scrolled frame never sends the ball to the wrong corner
    const frame = stage.getBoundingClientRect()
    const target = icon.getBoundingClientRect()
    const from = start()
    const to = { x: target.left - frame.left + target.width / 2, y: target.top - frame.top + target.height / 2 }
    if (isStill.matches) return arrive()
    play(whoosh)
    // The top of the arc grows with the frame but stays inside it
    const margin = 14
    const bend = {
      x: clamp((from.x + to.x) / 2 - frame.width * 0.08, margin, frame.width - margin),
      y: clamp(Math.min(from.y, to.y) - frame.height * 0.22, margin + from.r * 0.4, frame.height),
    }
    const ball = document.createElement("span")
    ball.className = "cart__fly"
    ball.setAttribute("aria-hidden", "true")
    ball.style.width = ball.style.height = `${from.r * 2}px`
    stage.append(ball)
    const length = 720 + Math.hypot(to.x - from.x, to.y - from.y) * 0.4
    const begun = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - begun) / length)
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
      const u = 1 - e
      const x = u * u * from.x + 2 * u * e * bend.x + e * e * to.x
      const y = u * u * from.y + 2 * u * e * bend.y + e * e * to.y
      // Shrinks and spins as it leaves the stage for the header
      ball.style.transform = `translate(${x - from.r}px, ${y - from.r}px) scale(${1 - e * 0.86}) rotate(${e * 540}deg)`
      ball.style.opacity = String(t < 0.92 ? 1 : (1 - t) / 0.08)
      if (t < 1) return requestAnimationFrame(step)
      ball.remove()
      arrive()
    }
    requestAnimationFrame(step)
  }

  // Never disabled: every press sends its own ball
  stage.querySelector(".cart__add").addEventListener("click", fly)
  icon.addEventListener("click", () => (said.textContent = count ? `${count} in the cart.` : "The cart is empty."))
  sound.addEventListener("click", () => {
    hasSound = !hasSound
    sound.setAttribute("aria-pressed", String(hasSound))
    sound.textContent = hasSound ? "Sound On" : "Sound Off"
  })

  return { start: ticker.start, stop: ticker.stop }
}
