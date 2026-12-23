/**
 * Building blocks for the project objects. A model is a plain list of
 * coloured shapes; `merge` bakes each list into one mesh, so an object made
 * of thirty pieces still costs a single draw call.
 */
import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

export type Vec3 = readonly [number, number, number]

/** A shape, its colour, and where it goes: position, then rotation in radians */
export type Part = readonly [shape: THREE.BufferGeometry, color: string, at?: Vec3, turn?: Vec3]

export interface Moving {
  parts?: readonly Part[]
  /** Parts that shine on their own: screens, flames, magic */
  lit?: readonly Part[]
  move(object: THREE.Object3D, time: number): void
}

export interface Model {
  parts: readonly Part[]
  lit?: readonly Part[]
  moving?: readonly Moving[]
  /** A glow around the object after dark */
  lamp?: { color: string; at: Vec3; size: number }
}

export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
export const cyl = (top: number, bottom: number, h: number, sides = 10) => new THREE.CylinderGeometry(top, bottom, h, sides)
export const cone = (r: number, h: number, sides = 8) => new THREE.ConeGeometry(r, h, sides)
export const ball = (r: number, detail = 1) => new THREE.IcosahedronGeometry(r, detail)
export const ring = (r: number, tube: number, arc = Math.PI * 2) => new THREE.TorusGeometry(r, tube, 6, 22, arc)
export const slab = (points: readonly (readonly [number, number])[], depth: number) =>
  new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: false }).translate(0, 0, -depth / 2)

/** A four-pointed star, like the sparkle emoji */
export const sparkle = (r: number) => {
  const p: [number, number][] = []
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const d = i % 2 ? r * 0.3 : r
    p.push([Math.sin(a) * d, Math.cos(a) * d])
  }
  return slab(p, r * 0.3)
}

/** Draws "#" cells of a little bitmap as raised pixels, centred on the origin */
export function pixels(rows: readonly string[], size: number, color: string, at: Vec3, depth = 0.05): Part[] {
  const parts: Part[] = []
  rows.forEach((row, r) => {
    ;[...row].forEach((cell, c) => {
      if (cell !== "#") return
      parts.push([box(size, size, depth), color, [at[0] + (c - (row.length - 1) / 2) * size, at[1] - (r - (rows.length - 1) / 2) * size, at[2]]])
    })
  })
  return parts
}

export function merge(parts: readonly Part[]): THREE.BufferGeometry {
  const matrix = new THREE.Matrix4()
  const turn = new THREE.Euler()
  const color = new THREE.Color()
  const pieces = parts.map(([shape, paint, at = [0, 0, 0], rotation = [0, 0, 0]]) => {
    const g = shape.index ? shape.toNonIndexed() : shape.clone()
    g.deleteAttribute("uv")
    matrix.makeRotationFromEuler(turn.set(...rotation)).setPosition(...at)
    g.applyMatrix4(matrix)
    color.set(paint)
    const count = g.attributes.position.count
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) colors.set([color.r, color.g, color.b], i * 3)
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3))
    return g
  })
  const merged = mergeGeometries(pieces)
  pieces.forEach((p) => p.dispose())
  return merged
}
