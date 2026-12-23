/**
 * What drifts through the air: petals in spring, leaves in autumn, snow in
 * winter and fireflies on summer nights. One cloud of points, moved entirely
 * on the graphics chip.
 */
import * as THREE from "three"
import { damp, mulberry32 } from "../utils/math.ts"
import type { WeatherKind } from "./seasons.ts"

const HEIGHT = 62

interface Look {
  colors: [string, string]
  size: number
  fall: number
  sway: number
  shape: number
}

const LOOKS: Record<WeatherKind, Look> = {
  petals: { colors: ["#ffd3e2", "#f79fc0"], size: 0.62, fall: 1.7, sway: 3.2, shape: 1 },
  leaves: { colors: ["#e9862c", "#c8472a"], size: 0.8, fall: 2.3, sway: 3.6, shape: 1 },
  snow: { colors: ["#ffffff", "#dfeaff"], size: 0.5, fall: 3.4, sway: 1.5, shape: 0 },
  fireflies: { colors: ["#ffe98a", "#c8ff7a"], size: 0.75, fall: 0, sway: 2.2, shape: 2 },
}

/** How much of the cloud of points each kind of weather uses */
const AMOUNT: Record<WeatherKind, number> = { petals: 0.45, leaves: 0.4, snow: 1, fireflies: 0.3 }

export function createWeather(count: number) {
  const rand = mulberry32(99)
  const positions = new Float32Array(count * 3)
  const seeds = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2
    const r = Math.sqrt(rand()) * 78
    positions.set([Math.cos(a) * r, rand(), Math.sin(a) * r], i * 3)
    seeds.set([rand(), rand(), rand(), rand()], i * 4)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4))

  const uniforms = {
    uTime: { value: 0 },
    uFall: { value: 0 },
    uSway: { value: 0 },
    uSize: { value: 1 },
    uPixels: { value: 1 },
    uShape: { value: 0 },
    uAlpha: { value: 0 },
    uLight: { value: new THREE.Color() },
    uColorA: { value: new THREE.Color() },
    uColorB: { value: new THREE.Color() },
  }
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uTime, uFall, uSway, uSize, uPixels, uShape;
      varying float vMix, vAngle, vFade;
      const float H = ${HEIGHT.toFixed(1)};
      void main() {
        vec3 p = position;
        if (uShape > 1.5) {
          // Fireflies wander close to the ground and blink
          p.y = 2.5 + position.y * 9.0 + sin(uTime * (0.3 + aSeed.x) + aSeed.y * 6.28) * 1.4;
          vFade = pow(0.5 + 0.5 * sin(uTime * (0.8 + aSeed.z) + aSeed.w * 6.28), 2.0);
        } else {
          p.y = mod(position.y * H - uTime * uFall * (0.7 + 0.6 * aSeed.x), H);
          vFade = smoothstep(0.0, 3.0, p.y) * smoothstep(H, H - 10.0, p.y);
        }
        p.x += sin(uTime * (0.3 + aSeed.y * 0.5) + aSeed.z * 6.28) * uSway;
        p.z += cos(uTime * (0.25 + aSeed.z * 0.5) + aSeed.y * 6.28) * uSway;
        vMix = aSeed.x;
        vAngle = aSeed.w * 6.28 + uTime * (aSeed.y - 0.5) * 4.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uSize * (0.6 + 0.8 * aSeed.w) * uPixels / -mv.z, 1.5, 26.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorA, uColorB;
      uniform float uShape, uAlpha;
      uniform vec3 uLight;
      varying float vMix, vAngle, vFade;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float alpha;
        if (uShape > 0.5 && uShape < 1.5) {
          q = mat2(cos(vAngle), -sin(vAngle), sin(vAngle), cos(vAngle)) * q;
          alpha = 1.0 - smoothstep(0.38, 0.48, length(q * vec2(1.0, 1.9)));
        } else if (uShape > 1.5) {
          alpha = pow(max(0.0, 1.0 - length(q) * 2.0), 1.6);
        } else {
          alpha = 1.0 - smoothstep(0.22, 0.5, length(q));
        }
        gl_FragColor = vec4(mix(uColorA, uColorB, vMix) * uLight, alpha * vFade * uAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const points = new THREE.Points(geometry, material)
  points.name = "weather"
  points.frustumCulled = false
  points.renderOrder = 3

  let current: WeatherKind | null = null
  let wanted: WeatherKind | null = null

  function wear(kind: WeatherKind) {
    current = kind
    const look = LOOKS[kind]
    uniforms.uColorA.value.set(look.colors[0])
    uniforms.uColorB.value.set(look.colors[1])
    uniforms.uSize.value = look.size
    uniforms.uFall.value = look.fall
    uniforms.uSway.value = look.sway
    uniforms.uShape.value = look.shape
    geometry.setDrawRange(0, Math.round(count * AMOUNT[kind]))
  }

  return {
    points,
    set: (kind: WeatherKind) => (wanted = kind),
    /** `pixels` is how many screen pixels one unit covers at distance 1 */
    update(dt: number, time: number, night: number, pixels: number) {
      const alpha = uniforms.uAlpha
      // Fade the old weather out before the new one blows in
      if (wanted !== current && (alpha.value < 0.02 || !current)) wear(wanted!)
      const showing = wanted === current ? (current === "fireflies" ? Math.max(0, night - 0.3) * 1.4 : 0.92) : 0
      alpha.value += (showing - alpha.value) * damp(2.2, dt)
      uniforms.uTime.value = time
      uniforms.uPixels.value = pixels
      // Drawn unlit, so moonlight has to be mixed in here; fireflies bring their own light
      if (current === "fireflies") uniforms.uLight.value.setScalar(1.7)
      else uniforms.uLight.value.setRGB(1 - night * 0.62, 1 - night * 0.5, 1 - night * 0.18)
      points.visible = alpha.value > 0.01
    },
  }
}
