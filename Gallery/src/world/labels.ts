/**
 * Floating name tags above each valley, the summit and the cave door. They are real DOM
 * buttons (via CSS2DRenderer), so text stays crisp and they are clickable. `arrange` hides
 * the ones that are behind the mountain or on top of another tag.
 */
import * as THREE from "three"
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js"
import type { Section } from "../data/sections.ts"
import { intersectTerrain, type IslandPart } from "./picking.ts"
import { SPOTS } from "./projects/spots.ts"
import { CAVE_ANGLE, CAVE_T, heightAt, valleyPoint } from "./terrain.ts"

export interface LabelHandlers {
  select(part: IslandPart): void
  hover(part: IslandPart | null): void
}

interface Label {
  object: CSS2DObject
  /** Behind the mountain, as last checked */
  buried: boolean
  width: number
  height: number
}

function labelElement(text: string, count: number, accent: string, handlers: LabelHandlers, part: IslandPart) {
  const el = document.createElement("button")
  el.type = "button"
  el.className = "valley-label"
  // The dock offers the same choices to keyboard and screen-reader users
  el.tabIndex = -1
  el.style.setProperty("--accent", accent)
  el.innerHTML = `<span class="dot" aria-hidden="true"></span><span class="valley-label__name"></span><span class="valley-label__count">${count}</span>`
  el.querySelector(".valley-label__name")!.textContent = text
  el.addEventListener("click", (e) => {
    e.stopPropagation()
    handlers.select(part)
  })
  el.addEventListener("pointerenter", () => handlers.hover(part))
  el.addEventListener("pointerleave", () => handlers.hover(null))
  return el
}

export function createLabels(sections: readonly Section[], counts: Map<string, number>, total: number, insideCount: number, handlers: LabelHandlers) {
  const labels = new Map<string, Label>()
  const add = (key: string, element: HTMLElement, x: number, y: number, z: number) => {
    const object = new CSS2DObject(element)
    object.position.set(x, y, z)
    labels.set(key, { object, buried: false, width: 0, height: 0 })
  }

  add("summit", labelElement("All Projects", total, "#38bdf8", handlers, { kind: "summit" }), 0, heightAt(0, 0) + 6.5, 0)
  labels.get("summit")!.object.element.classList.add("valley-label--summit")
  for (const s of sections) {
    const p = valleyPoint(s.angle, 0.5)
    add(s.id, labelElement(s.label, counts.get(s.id) ?? 0, s.accent, handlers, { kind: "valley", id: s.id }), p.x, p.y + 8, p.z)
  }
  const door = valleyPoint(CAVE_ANGLE, CAVE_T)
  const cave = labelElement("Inside The Mountain", insideCount, "#c8553d", handlers, { kind: "cave" })
  // Phones only have room for "Inside"
  cave.querySelector(".valley-label__name")!.innerHTML = `Inside<span class="valley-label__extra"> The Mountain</span>`
  add("cave", cave, door.x, door.y + 10, door.z)

  // A small tag that names whichever project object is lit up
  const tagElement = document.createElement("div")
  tagElement.className = "project-tag"
  const tag = new CSS2DObject(tagElement)
  tag.visible = false

  let active: string | null = null
  let hovered: string | null = null
  let turn = 0
  const point = new THREE.Vector3()
  const ray = new THREE.Vector3()

  return {
    objects: [...[...labels.values()].map((l) => l.object), tag],
    /** Mark one label as active (the open valley); an open valley hides the others */
    setActive(key: string | null) {
      active = key
      for (const [k, { object }] of labels) object.element.classList.toggle("is-active", k === key)
    },
    setHovered(key: string | null) {
      hovered = key
      for (const [k, { object }] of labels) object.element.classList.toggle("is-hovered", k === key)
    },
    /** Show a project's name above its object */
    setTag(slug: string | null) {
      const spot = slug ? SPOTS.find((s) => s.project.slug === slug) : undefined
      tag.visible = !!spot
      if (!spot) return
      tagElement.textContent = spot.project.name
      tagElement.style.setProperty("--accent", spot.section.accent)
      tag.position.set(spot.x, spot.y + 6.6, spot.z)
    },
    /** Decide which labels to show. `covered` is the share of the width under the side panel. Call it a few times a second. */
    arrange(camera: THREE.PerspectiveCamera, width: number, height: number, covered: number) {
      const keys = [...labels.keys()]
      // Checking against the terrain is the slow part, so look behind the mountain for one label at a time
      const checking = labels.get(keys[turn++ % keys.length])!
      ray.copy(checking.object.position).sub(camera.position)
      const distance = ray.length()
      const hit = intersectTerrain(camera.position, ray.divideScalar(distance), distance)
      checking.buried = !!hit && Math.hypot(hit.x - camera.position.x, hit.y - camera.position.y, hit.z - camera.position.z) < distance - 1

      const inValley = active !== null && active !== "summit"
      const placed: { x: number; y: number; w: number; h: number }[] = []
      // The open and hovered labels win, then the nearest ones
      const rank = (key: string) => (key === active ? -2e6 : key === hovered ? -1e6 : key === "summit" ? 0 : labels.get(key)!.object.position.distanceTo(camera.position))
      for (const key of keys.sort((a, b) => rank(a) - rank(b))) {
        const label = labels.get(key)!
        const el = label.object.element
        if (el.offsetWidth) {
          label.width = el.offsetWidth
          label.height = el.offsetHeight
        }
        point.copy(label.object.position).project(camera)
        const box = { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height, w: label.width, h: label.height }
        const crowded = placed.some((b) => Math.abs(b.x - box.x) < (b.w + box.w) / 2 + 4 && Math.abs(b.y - box.y) < (b.h + box.h) / 2 + 2)
        const underPanel = covered > 0 && box.x + box.w / 2 > width * (1 - covered)
        const show = key === active || (!inValley && !label.buried && !crowded && !underPanel)
        el.classList.toggle("is-away", !show)
        if (show) placed.push(box)
      }
    },
  }
}
