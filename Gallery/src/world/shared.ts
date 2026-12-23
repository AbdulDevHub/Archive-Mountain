/**
 * Values that many materials share, so a single change (snow settling, night
 * falling) reaches every roof, tree, window and lamp on the island at once.
 */
import * as THREE from "three"

const uSnow = { value: 0 }

/** Let snow lie on the upward-facing sides of a material */
export function withSnow<T extends THREE.Material>(material: T): T {
  material.onBeforeCompile = addSnow
  return material
}

// One shared function, so three.js compiles the shader once for every material that uses it
function addSnow(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.uniforms.uSnow = uSnow
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform float uSnow;")
    .replace(
      "#include <normal_fragment_maps>",
      `#include <normal_fragment_maps>
      float facingUp = (vec4(normal, 0.0) * viewMatrix).y;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.92, 0.98), smoothstep(0.5, 0.86, facingUp) * uSnow);`,
    )
}

export const setRoofSnow = (amount: number) => (uSnow.value = amount)

// ---------- Lamps: brighter as it gets dark ----------

type Lamp = (night: number) => void
const lamps: Lamp[] = []

export function onNight(lamp: Lamp) {
  lamps.push(lamp)
}

let lastNight = -1
export function setNight(night: number) {
  if (Math.abs(night - lastNight) < 0.002) return
  lastNight = night
  for (const lamp of lamps) lamp(night)
}

/** A soft round glow that faces the camera and only shows after dark */
let haloTexture: THREE.DataTexture | null = null
export function halo(color: string, size: number, strength = 0.55): THREE.Sprite {
  if (!haloTexture) {
    const n = 64
    const data = new Uint8Array(n * n * 4)
    for (let i = 0; i < n * n; i++) {
      const d = Math.hypot((i % n) - 31.5, Math.floor(i / n) - 31.5) / 31.5
      data.set([255, 255, 255, Math.round(255 * Math.pow(Math.max(0, 1 - d), 2.2))], i * 4)
    }
    haloTexture = new THREE.DataTexture(data, n, n)
    haloTexture.magFilter = haloTexture.minFilter = THREE.LinearFilter
    haloTexture.needsUpdate = true
  }
  const material = new THREE.SpriteMaterial({ map: haloTexture, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
  const sprite = new THREE.Sprite(material)
  sprite.scale.setScalar(size)
  onNight((night) => {
    material.opacity = night * strength
    sprite.visible = night > 0.02
  })
  return sprite
}

/**
 * A shaft of light that is bright at its source and melts away along its
 * length and at its edges. The geometry's uv.y must run from source (0) to tip (1).
 */
export function lightShaft(color: string, additive = true) {
  const uniforms = { uColor: { value: new THREE.Color(color) }, uStrength: { value: 0 } }
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalMatrix * normal;
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uStrength;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vView;
      void main() {
        float edge = pow(abs(dot(normalize(vNormalV), normalize(vView))), 1.6);
        float along = pow(1.0 - vUv.y, 1.7);
        gl_FragColor = vec4(uColor, edge * along * uStrength);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  return { material, uniforms }
}
