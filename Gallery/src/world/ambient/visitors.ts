/** The island's visitors: a hot-air balloon, a sailboat and the summit flag */
import * as THREE from "three"
import { onNight } from "../shared.ts"
import { heightAt } from "../terrain.ts"

const flat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.8, ...extra })

function shadowed<T extends THREE.Object3D>(object: T): T {
  object.traverse((o) => {
    o.castShadow = true
    o.receiveShadow = true
  })
  return object
}

export function createBalloon() {
  const balloon = new THREE.Group()
  // Envelope built from eight sphere slices in alternating colours, for stripes
  const envelope = new THREE.Group()
  const stripes = [flat("#ff7a59"), flat("#ffd166")]
  for (let i = 0; i < 8; i++) {
    const slice = new THREE.SphereGeometry(2.4, 1, 6, (i * Math.PI) / 4, Math.PI / 4)
    envelope.add(new THREE.Mesh(slice, stripes[i % 2]))
  }
  envelope.scale.y = 1.2
  envelope.position.y = 3.6
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), flat("#a47148"))
  for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 3), flat("#5b4636"))
    rope.position.set(x, 1.1, z)
    balloon.add(rope)
  }
  balloon.add(envelope, basket)
  shadowed(balloon)

  let angle = 2.2
  return {
    object: balloon,
    update(dt: number, time: number) {
      angle += dt * 0.025
      balloon.position.set(Math.cos(angle) * 52, 34 + Math.sin(time * 0.4) * 2, Math.sin(angle) * 52)
      balloon.rotation.y = time * 0.05
    },
  }
}

export function createSailboat() {
  const boat = new THREE.Group()
  // The deck's outline seen from above, pointed at the bow; the hull narrows towards the keel
  const outline = new THREE.Shape([[0, 2.4], [0.75, 1], [0.8, -0.8], [0.6, -1.9], [-0.6, -1.9], [-0.8, -0.8], [-0.75, 1]].map(([x, z]) => new THREE.Vector2(x, z)))
  const hullShape = new THREE.ExtrudeGeometry(outline, { depth: 0.8, bevelEnabled: false }).rotateX(Math.PI / 2)
  const deck = hullShape.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < deck.count; i++) if (deck.getY(i) < -0.4) deck.setXYZ(i, deck.getX(i) * 0.55, deck.getY(i), deck.getZ(i) * 0.8)
  const hull = new THREE.Mesh(hullShape, flat("#ffffff"))
  hull.position.y = 0.75
  const stripe = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: 0.16, bevelEnabled: false }).rotateX(Math.PI / 2).scale(1.04, 1, 1.03), flat("#2d6cdf"))
  stripe.position.y = 0.72
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 4), flat("#7a5a43"))
  mast.position.y = 2.4
  const sailShape = new THREE.BufferGeometry()
  sailShape.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.9, -0.12, 0, 4.3, -0.12, 0.35, 0.9, -1.9, 0, 0.8, 0.12, 0, 4, 0.12, -0.3, 0.8, 1.9], 3))
  sailShape.computeVertexNormals()
  const sail = new THREE.Mesh(sailShape, flat("#ff8f6b", { side: THREE.DoubleSide }))
  sail.position.y = 0.2
  boat.add(hull, stripe, mast, sail)
  shadowed(boat)

  let angle = 0.4
  return {
    object: boat,
    update(dt: number, time: number) {
      angle -= dt * 0.03
      boat.position.set(Math.cos(angle) * 86, Math.sin(time * 1.3) * 0.15, Math.sin(angle) * 86)
      // Sail along the circle and rock with the waves
      boat.rotation.set(Math.sin(time * 1.1) * 0.06, -angle + Math.PI, Math.sin(time * 0.9) * 0.08)
    },
  }
}

const FLAG = { width: 3.8, height: 2.4, pole: 5.6 }
const GITHUB_MARK =
  "M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 2.9.8.1-.6.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2Z"

/** White cloth with the GitHub mark (a 24-unit icon) in the middle */
function clothTexture() {
  const canvas = document.createElement("canvas")
  canvas.width = 608
  canvas.height = 384
  const ctx = canvas.getContext("2d")!
  ctx.fillStyle = "#f3f6fa"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const scale = 12.5
  ctx.translate(canvas.width / 2 - 12 * scale, canvas.height / 2 - 12 * scale)
  ctx.scale(scale, scale)
  ctx.fillStyle = "#1b2a3d"
  ctx.fill(new Path2D(GITHUB_MARK))
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** The flag on the summit, which links to the source on GitHub. It waves by bending its vertices each frame. */
export function createSummitFlag() {
  const group = new THREE.Group()
  group.position.set(0, heightAt(0, 0) - 0.3, 0)

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, FLAG.pole, 6), flat("#8d7b70"))
  pole.position.y = FLAG.pole / 2
  const cloth = new THREE.PlaneGeometry(FLAG.width, FLAG.height, 14, 4)
  cloth.translate(FLAG.width / 2, 0, 0)
  const base = Float32Array.from(cloth.attributes.position.array)
  const map = clothTexture()
  const material = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: "#ffffff", roughness: 0.9, side: THREE.DoubleSide })
  let night = 0
  let active = false
  const glow = () => (material.emissiveIntensity = 0.1 + night * 0.45 + (active ? 0.2 : 0))
  onNight((amount) => {
    night = amount
    glow()
  })
  glow()
  const flag = new THREE.Mesh(cloth, material)
  flag.position.y = FLAG.pole - FLAG.height / 2 - 0.1
  const cairn = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), flat("#9b8f86"))
  cairn.position.y = 0.2
  group.add(pole, flag, cairn)
  shadowed(group)

  // Never drawn: a forgiving shape for the pointer, a little larger than the flag
  const target = new THREE.Mesh(new THREE.BoxGeometry(FLAG.width + 1.4, FLAG.pole + 0.6, 0.6))
  target.position.set(FLAG.width / 2 - 0.1, FLAG.pole / 2 + 0.3, 0)
  target.visible = false
  group.add(target)

  const pos = cloth.attributes.position as THREE.BufferAttribute
  return {
    object: group,
    target,
    update(time: number) {
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3]
        // Waves grow towards the free edge of the flag
        pos.setZ(i, Math.sin(x * 1.7 - time * 4) * 0.09 * x)
      }
      pos.needsUpdate = true
      cloth.computeVertexNormals()
    },
    /** Swing round the pole so the mark always faces the camera */
    face(azimuth: number) {
      group.rotation.y = azimuth
    },
    setActive(on: boolean) {
      if (on === active) return
      active = on
      flag.scale.setScalar(on ? 1.12 : 1)
      glow()
    },
  }
}
