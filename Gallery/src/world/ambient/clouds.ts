/** Soft clouds that drift around the island. They melt away before they pass between the camera and the island, so they never block the view. */
import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { mulberry32 } from "../../utils/math.ts"
import type { LiveLight } from "../lighting.ts"

export function createClouds(count: number) {
  const group = new THREE.Group()
  const rand = mulberry32(21)
  const material = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.3, transparent: true })
  const uNear = { value: 0 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNear = uNear
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vPuffY;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPuffY = position.y;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vPuffY;\nuniform float uNear;")
      .replace(
        "#include <opaque_fragment>",
        `#include <opaque_fragment>
        // Soft rims and undersides, and clear air close to the camera
        float rim = smoothstep(0.05, 0.55, abs(dot(normalize(vNormal), normalize(vViewPosition))));
        gl_FragColor.a *= rim * smoothstep(-1.1, 0.5, vPuffY) * smoothstep(uNear, uNear + 45.0, vViewPosition.z) * 0.95;
        if (gl_FragColor.a < 0.01) discard; // an unseen cloud must not hide what is behind it`,
      )
  }
  const clouds: { object: THREE.Mesh; radius: number; angle: number; speed: number }[] = []

  for (let i = 0; i < count; i++) {
    const puffs = 5 + Math.floor(rand() * 4)
    const parts: THREE.BufferGeometry[] = []
    for (let k = 0; k < puffs; k++) {
      const u = k / (puffs - 1) - 0.5
      // Big puffs in the middle, small ones at the ends, all sitting on a flat base
      const s = (1.3 + rand() * 0.9) * (1.35 - Math.abs(u) * 1.3)
      parts.push(new THREE.SphereGeometry(1, 14, 10).scale(s * 1.45, s, s * 1.15).translate(u * puffs * 1.75, s * 0.55, (rand() - 0.5) * 2))
    }
    const cloud = new THREE.Mesh(mergeGeometries(parts), material)
    parts.forEach((p) => p.dispose())
    cloud.renderOrder = 4 // after the surf, the weather and the lighthouse beam
    cloud.position.y = 40 + rand() * 14
    cloud.scale.setScalar(1 + rand() * 0.7)
    group.add(cloud)
    clouds.push({ object: cloud, radius: 74 + rand() * 62, angle: rand() * Math.PI * 2, speed: (0.006 + rand() * 0.01) * (rand() > 0.5 ? 1 : -1) })
  }

  return {
    group,
    /** `distance` is how far the camera is from the middle of the island */
    apply(light: LiveLight, distance: number) {
      uNear.value = Math.max(95, distance - 35)
      material.emissive.copy(light.skyHorizon)
      material.emissiveIntensity = 0.42 - light.night * 0.25
    },
    update(dt: number) {
      for (const c of clouds) {
        c.angle += c.speed * dt
        c.object.position.x = Math.cos(c.angle) * c.radius
        c.object.position.z = Math.sin(c.angle) * c.radius
        c.object.rotation.y = -c.angle + Math.PI / 2
      }
    },
  }
}
