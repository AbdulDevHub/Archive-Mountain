/** Puts every project's object on the island, and makes the chosen one hop up under a beam of light */
import * as THREE from "three"
import { damp } from "../../utils/math.ts"
import { mat } from "../landmarks/kit.ts"
import { halo, lightShaft, onNight } from "../shared.ts"
import { MODELS, signpost } from "./models.ts"
import { box, cyl, merge, ring, type Model, type Part } from "./parts.ts"
import { SPOTS } from "./spots.ts"

/** How far the plinth's top is above the ground at its centre */
const PLINTH = 0.45
const SCALE = 1.12

export interface ProjectObjects {
  group: THREE.Group
  /** Lift one project's object and light it up, or none */
  setActive(slug: string | null): void
  update(dt: number, time: number): void
  /** Runs even with reduced motion, so the chosen object still stands out */
  settle(dt: number): void
}

export function createProjectObjects(): ProjectObjects {
  const group = new THREE.Group()
  group.name = "projects"
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.72 })
  // Screens, flames and magic: unlit, and bright enough after dark to bloom
  const shine = new THREE.MeshBasicMaterial({ vertexColors: true })
  onNight((night) => shine.color.setScalar(1 + night * 0.7))

  const bodyOf = (parts: readonly Part[] | undefined, lit: readonly Part[] | undefined) => {
    const body = new THREE.Group()
    if (parts?.length) {
      const m = new THREE.Mesh(merge(parts), paint)
      m.castShadow = m.receiveShadow = true
      body.add(m)
    }
    if (lit?.length) body.add(new THREE.Mesh(merge(lit), shine))
    return body
  }

  const objects = SPOTS.map((spot, index) => {
    const model: Model = MODELS[spot.project.slug] ?? signpost(spot.section.accent)
    const stand = new THREE.Group()
    stand.position.set(spot.x, spot.y, spot.z)
    stand.rotation.y = spot.facing

    // The plinth goes deep, so it never hangs in the air on a slope
    const base = new THREE.Mesh(cyl(1.95, 2.15, 2, 12).translate(0, PLINTH - 1.02, 0), mat("#cfc6b6"))
    base.castShadow = base.receiveShadow = true
    const rim = new THREE.Mesh(ring(1.95, 0.07).rotateX(Math.PI / 2).translate(0, PLINTH, 0), mat(spot.section.accent))
    const plate = new THREE.Mesh(box(1.3, 0.3, 0.12).translate(0, PLINTH - 0.32, 1.98), mat(spot.section.accent))
    stand.add(base, rim, plate)

    const body = new THREE.Group()
    body.position.y = PLINTH
    body.scale.setScalar(SCALE)
    body.add(bodyOf(model.parts, model.lit))
    const moving = (model.moving ?? []).map(({ parts, lit, move }) => {
      const object = bodyOf(parts, lit)
      body.add(object)
      move(object, index * 3)
      return { object, move }
    })
    if (model.lamp) {
      const glow = halo(model.lamp.color, model.lamp.size)
      glow.position.set(...model.lamp.at)
      body.add(glow)
    }
    stand.add(body)
    group.add(stand)
    return { spot, body, moving, lift: 0, offset: index * 3 }
  })

  // One beam, moved to whichever object is chosen
  const beam = lightShaft("#ffffff", false)
  // Only the far wall of the beam is drawn, so it glows behind the object instead of washing it out
  beam.material.side = THREE.BackSide
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2, 11, 28, 1, true).translate(0, 5.5, 0), beam.material)
  beacon.renderOrder = 2
  beacon.visible = false
  group.add(beacon)
  let active: string | null = null

  return {
    group,
    setActive(slug) {
      active = slug
      const chosen = objects.find((o) => o.spot.project.slug === slug)
      if (!chosen) return
      beacon.position.set(chosen.spot.x, chosen.spot.y + PLINTH, chosen.spot.z)
      beam.uniforms.uColor.value.set(chosen.spot.section.accent).lerp(new THREE.Color("#ffffff"), 0.55)
      beam.uniforms.uStrength.value = 0
      beacon.visible = true
    },
    settle(dt) {
      const k = damp(9, dt)
      for (const o of objects) {
        const goal = o.spot.project.slug === active ? 1 : 0
        if (Math.abs(goal - o.lift) < 0.001) continue
        o.lift += (goal - o.lift) * k
        o.body.position.y = PLINTH + o.lift * 0.45
        o.body.scale.setScalar(SCALE * (1 + o.lift * 0.14))
      }
      const strength = beam.uniforms.uStrength
      strength.value += ((active ? 0.9 : 0) - strength.value) * k
      if (!active && strength.value < 0.01) beacon.visible = false
    },
    update(_dt, time) {
      for (const o of objects) for (const { object, move } of o.moving) move(object, time + o.offset)
    },
  }
}
