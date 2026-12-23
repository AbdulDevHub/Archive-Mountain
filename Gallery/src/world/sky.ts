/** The sky dome: a gradient with a sun or moon, and stars after dark. It moves with the camera, so the horizon never shows an edge. */
import * as THREE from "three"
import { direction, type LiveLight } from "./lighting.ts"

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uDisc;
  uniform vec3 uDiscColor;
  uniform float uNight;
  uniform float uTime;
  varying vec3 vDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  void main() {
    vec3 dir = normalize(vDir);
    float h = max(dir.y, 0.0);
    vec3 color = mix(uHorizon, uTop, pow(h, 0.55));

    float d = max(dot(dir, uDisc), 0.0);
    // Below the horizon only the soft glow remains, and it matches the haze over the sea
    float above = smoothstep(-0.004, 0.012, dir.y);
    color += uDiscColor * pow(d, 14.0) * mix(0.24, 0.1, uNight);
    color += uDiscColor * smoothstep(0.9991, 0.9995, d) * above * mix(1.8, 1.1, uNight);

    if (uNight > 0.02 && dir.y > 0.0) {
      vec3 q = dir * 150.0;
      vec3 cell = floor(q);
      float r = hash(cell);
      float star = step(0.982, r) * smoothstep(0.42, 0.05, length(q - cell - 0.5));
      float twinkle = 0.7 + 0.3 * sin(uTime * (1.0 + r * 40.0 - 39.0) * 2.0 + r * 900.0);
      color += vec3(0.85, 0.92, 1.0) * star * twinkle * uNight * smoothstep(0.02, 0.14, dir.y) * 1.3;
    }
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function createSky() {
  const uniforms = {
    uTop: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uDisc: { value: new THREE.Vector3() },
    uDiscColor: { value: new THREE.Color() },
    uNight: { value: 0 },
    uTime: { value: 0 },
  }
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), material)
  mesh.name = "sky"
  mesh.renderOrder = -1
  mesh.frustumCulled = false
  return {
    mesh,
    apply(light: LiveLight, turn: number, camera: THREE.Vector3, time: number) {
      mesh.position.copy(camera)
      uniforms.uTop.value.copy(light.skyTop)
      uniforms.uHorizon.value.copy(light.skyHorizon)
      uniforms.uDiscColor.value.copy(light.sunColor)
      direction(light.discElevation, light.discAzimuth - turn, uniforms.uDisc.value)
      uniforms.uNight.value = light.night
      uniforms.uTime.value = time
    },
  }
}
