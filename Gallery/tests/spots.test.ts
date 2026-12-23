import { describe, expect, it } from "vitest"
import { PROJECTS } from "../src/data/projects.ts"
import { SECTIONS } from "../src/data/sections.ts"
import { partAt, spotOnRay } from "../src/world/picking.ts"
import { MODELS } from "../src/world/projects/models.ts"
import { merge } from "../src/world/projects/parts.ts"
import { SLOTS, slotPosition, SPOTS } from "../src/world/projects/spots.ts"
import { slopeAt } from "../src/world/terrain.ts"

describe("project objects", () => {
  it("gives every project a place, and an object of its own", () => {
    expect(SPOTS.map((s) => s.project.slug).sort()).toEqual(PROJECTS.map((p) => p.slug).sort())
    expect(PROJECTS.filter((p) => !MODELS[p.slug]).map((p) => p.name)).toEqual([])
  })

  it("has no objects left over from projects that are gone", () => {
    const slugs = new Set(PROJECTS.map((p) => p.slug))
    expect(Object.keys(MODELS).filter((slug) => !slugs.has(slug))).toEqual([])
  })

  it("puts every slot on dry, fairly level ground in its own valley, clear of the others", () => {
    for (const section of SECTIONS) {
      const places = SLOTS[section.landmark].map((slot) => slotPosition(section, slot))
      places.forEach((p, i) => {
        const where = `${section.landmark} slot ${i}`
        expect(p.y, where).toBeGreaterThan(1)
        expect(slopeAt(p.x, p.z), where).toBeLessThan(0.13)
        expect(partAt(p.x, p.z), where).toEqual({ kind: "valley", id: section.id })
        for (const other of places.slice(0, i)) expect(Math.hypot(p.x - other.x, p.z - other.z), where).toBeGreaterThan(4.4)
      })
    }
  })

  it("builds every model within its plinth's reach", () => {
    for (const [slug, model] of Object.entries(MODELS)) {
      const g = merge([...model.parts, ...(model.lit ?? [])])
      g.computeBoundingBox()
      const { min, max } = g.boundingBox!
      expect(Math.max(max.x, -min.x, max.z, -min.z), slug).toBeLessThan(1.9)
      expect(max.y, slug).toBeLessThan(4)
      expect(min.y, slug).toBeGreaterThan(-0.4)
      expect(Number.isFinite(max.y), slug).toBe(true)
    }
  })
})

describe("picking a project object", () => {
  const spot = SPOTS[0]
  const above = { x: spot.x, y: spot.y + 50, z: spot.z }
  const down = { x: 0, y: -1, z: 0 }

  it("finds the object under the pointer", () => {
    expect(spotOnRay(above, down, 50)?.project.slug).toBe(spot.project.slug)
  })

  it("ignores objects behind a hill, behind the camera, or off to the side", () => {
    expect(spotOnRay(above, down, 20)).toBeNull()
    expect(spotOnRay(above, { x: 0, y: 1, z: 0 }, Infinity)).toBeNull()
    expect(spotOnRay({ ...above, x: spot.x + 60, z: spot.z + 60 }, down, Infinity)).toBeNull()
  })
})
