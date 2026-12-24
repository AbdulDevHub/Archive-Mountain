import { ease, loop, mix, shader } from "./helpers.js"

/** Follows each ray of light as the black hole bends it, and adds up the glowing disc it passes through */
const RING = `
uniform vec2 uLook;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.2; }
void main() {
  float wide = max(uSize.x / uSize.y, 1.0);
  vec2 p = (gl_FragCoord.xy - vec2(uSize.x * (0.5 + (uLook.x - 0.5) * 0.3), uSize.y * 0.965)) / uSize.y;
  p *= mix(1.25, 1.0, step(1.2, uSize.x / uSize.y));
  float tilt = 0.13 + uLook.y * 0.09;
  vec3 at = vec3(0.0, -sin(tilt), -cos(tilt)) * 13.0;
  vec3 ahead = normalize(-at);
  vec3 side = vec3(1, 0, 0);
  vec3 up = cross(ahead, side);
  vec3 go = normalize(ahead * 1.35 + side * p.x + up * p.y);
  vec3 spin = cross(at, go);
  float h2 = dot(spin, spin);
  vec3 color = vec3(0);
  float lost = 0.0, nearest = 99.0;
  for (int i = 0; i < 90; i++) {
    float r = length(at);
    nearest = min(nearest, r);
    if (r < 1.0) { lost = 1.0; break; }
    if (r > 16.0) break;
    float step_ = clamp(r * 0.11, 0.05, 1.1);
    go += -1.5 * h2 * at / pow(r, 5.0) * step_;
    vec3 next = at + go * step_;
    if (at.y * next.y < 0.0) {
      vec3 hit = mix(at, next, at.y / (at.y - next.y));
      float d = length(hit.xz);
      if (d > 2.4 && d < 9.5) {
        float a = atan(hit.z, hit.x) + d * 0.55 - uTime * 0.35;
        float streak = cloud(vec2(cos(a), sin(a)) * d * 0.9 + vec2(d * 2.6, 0.0));
        float glow = smoothstep(2.4, 3.1, d) * exp(-(d - 2.6) * 0.5) * (0.35 + 1.5 * streak);
        color += mix(vec3(0.33, 0.12, 1.0), vec3(1.0, 0.84, 1.0), clamp(glow * 1.15, 0.0, 1.0)) * glow * 1.5;
      }
    }
    at = next;
  }
  if (lost < 0.5) {
    vec2 sky = go.xy / max(0.2, abs(go.z)) * 42.0;
    vec2 cell = floor(sky);
    float star = hash(cell);
    vec2 spot = fract(sky) - 0.5 - (vec2(hash(cell + 3.0), hash(cell + 9.0)) - 0.5) * 0.7;
    color += step(0.93, star) * smoothstep(0.09, 0.0, length(spot)) * (0.5 + 0.5 * sin(uTime * 1.3 + star * 90.0)) * vec3(0.85, 0.8, 1.0);
  }
  color += vec3(0.2, 0.09, 0.55) * exp(-length(p * vec2(1.0, 1.5)) * 4.2) * 0.7;
  color = 1.0 - exp(-color * 1.35);
  gl_FragColor = vec4(color + vec3(0.022, 0.012, 0.05), 1.0);
}`

export default function mount(stage) {
  stage.innerHTML = `<canvas aria-hidden="true"></canvas>
    <div class="light__page">
      <h3>Everything Leans Towards The Light</h3>
      <div class="light__cards"><p>This edge catches it.</p><p>So does this one.</p><p>The shadows fall away.</p></div>
    </div>`
  const draw = shader(stage.querySelector("canvas"), RING, 1.25)
  if (!draw) stage.classList.add("is-flat")
  const look = { x: 0.5, y: 0.5 }
  const wanted = { x: 0.5, y: 0.5 }
  stage.addEventListener("pointermove", (e) => {
    const box = stage.getBoundingClientRect()
    wanted.x = (e.clientX - box.left) / box.width
    wanted.y = (e.clientY - box.top) / box.height
  })
  stage.addEventListener("pointerleave", () => Object.assign(wanted, { x: 0.5, y: 0.5 }))
  return loop((time, seconds) => {
    look.x = mix(look.x, wanted.x, ease(4, seconds))
    look.y = mix(look.y, wanted.y, ease(4, seconds))
    stage.style.setProperty("--lx", look.x.toFixed(3))
    draw?.({ uTime: time, uLook: [look.x, look.y] })
  })
}
