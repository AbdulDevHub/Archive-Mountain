/** The way into the Inside The Mountain page: a mine entrance in the hillside, with a cart on its rails */
import * as THREE from "three"
import { CAVE_ANGLE, CAVE_T } from "../terrain.ts"
import { halo } from "../shared.ts"
import { createSite, glow, mat, mesh, placeOnGround, type Landmark } from "./kit.ts"

function doorway(width: number, height: number): THREE.Shape {
  const half = width / 2
  const shape = new THREE.Shape()
  shape.moveTo(-half, 0)
  shape.lineTo(-half, height - half)
  shape.absarc(0, height - half, half, Math.PI, 0, true)
  shape.lineTo(half, 0)
  return shape
}

export function createCave(): Landmark {
  const site = createSite(CAVE_ANGLE, CAVE_T)
  const rock = mat("#8d8178")
  const paleRock = mat("#a59789")
  const wood = mat("#8a5f3c")

  // Boulders around the opening tie it into the slope behind
  const entrance = new THREE.Group()
  const boulders: [number, number, number, number, THREE.Material][] = [
    [-3.6, 1.4, -1.4, 2.5, rock],
    [3.6, 1.3, -1.4, 2.4, paleRock],
    [-2.3, 4.6, -2, 2.3, paleRock],
    [2.2, 4.8, -2.1, 2.4, rock],
    [0, 5.9, -2.6, 2.2, paleRock],
    [0, 2.4, -4.2, 4.2, rock],
  ]
  boulders.forEach(([x, y, z, size, material], i) => {
    const boulder = mesh(new THREE.IcosahedronGeometry(size, 0), material)
    boulder.position.set(x, y, z)
    boulder.rotation.set(i * 1.3, i * 0.8, i * 0.5)
    entrance.add(boulder)
  })

  // The dark tunnel mouth, just in front of the rock, with a warm light deep inside
  const mouth = new THREE.Mesh(new THREE.ShapeGeometry(doorway(4.2, 5)), new THREE.MeshBasicMaterial({ color: "#1d1614" }))
  mouth.position.z = 0.72
  const inner = new THREE.Mesh(new THREE.ShapeGeometry(doorway(2.4, 3.2)), new THREE.MeshBasicMaterial({ color: "#7a3f16" }))
  inner.position.z = 0.76
  const ember = new THREE.Mesh(new THREE.ShapeGeometry(doorway(1.2, 1.8)), new THREE.MeshBasicMaterial({ color: "#ffb650" }))
  ember.position.z = 0.8
  entrance.add(mouth, inner, ember)

  // Timber frame and two lanterns
  for (const side of [-1, 1]) {
    const post = mesh(new THREE.BoxGeometry(0.6, 5.2, 0.7), wood)
    post.position.set(side * 2.3, 2.5, 1)
    const lantern = mesh(new THREE.OctahedronGeometry(0.42), glow("#ffc15e", 3), false)
    lantern.position.set(side * 2.3, 3.7, 1.6)
    const shine = halo("#ffb04a", 5, 0.5)
    shine.position.copy(lantern.position)
    entrance.add(post, lantern, shine)
  }
  const lintel = mesh(new THREE.BoxGeometry(6, 0.75, 0.9), wood)
  lintel.position.set(0, 5.2, 1)
  entrance.add(lintel)
  placeOnGround(site, entrance, 0, 0, 0.4)

  // Rails run out of the tunnel and follow the slope down
  const railMat = mat("#5b6672")
  for (let i = 0; i < 6; i++) {
    const sleeper = mesh(new THREE.BoxGeometry(2.3, 0.16, 0.4), wood)
    placeOnGround(site, sleeper, 0, 1.6 + i * 0.95, -0.12)
  }
  const start = new THREE.Vector3(0, site.groundY(0, 1) + 0.3, 1)
  const end = new THREE.Vector3(0, site.groundY(0, 6.8) + 0.3, 6.8)
  const track = new THREE.Group()
  track.position.copy(start).lerp(end, 0.5)
  track.rotation.x = Math.atan2(start.y - end.y, end.z - start.z)
  const length = start.distanceTo(end)
  for (const side of [-0.72, 0.72]) {
    const rail = mesh(new THREE.BoxGeometry(0.14, 0.16, length), railMat)
    rail.position.x = side
    track.add(rail)
  }

  const cart = new THREE.Group()
  const tub = mesh(new THREE.CylinderGeometry(1.25, 0.9, 1.1, 4, 1), mat("#c8553d"))
  tub.rotation.y = Math.PI / 4
  tub.position.y = 1
  cart.add(tub)
  const gems = ["#38bdf8", "#ffd166", "#8b5cf6"]
  gems.forEach((color, i) => {
    const gem = mesh(new THREE.OctahedronGeometry(0.42), glow(color, 0.8), false)
    gem.position.set((i - 1) * 0.45, 1.65 + (i % 2) * 0.15, (i % 2) * 0.3)
    cart.add(gem)
  })
  for (const x of [-0.72, 0.72]) {
    for (const z of [-0.5, 0.5]) {
      const wheel = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 8), railMat)
      wheel.rotation.z = Math.PI / 2
      wheel.position.set(x, 0.35, z)
      cart.add(wheel)
    }
  }
  track.add(cart)
  site.group.add(track)

  return {
    group: site.group,
    update(_dt, time) {
      // The cart rolls slowly in and out of the tunnel mouth
      cart.position.z = 0.6 + Math.sin(time * 0.5) * 1.3
    },
  }
}
