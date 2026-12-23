/**
 * Owns the three.js renderer, scene and render loop, and turns pointer input
 * into island events (hover / select). Knows nothing about the DOM panel or
 * routing: main.ts wires those together.
 */
import { BloomEffect, EffectComposer, EffectPass, RenderPass, TiltShiftEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing"
import * as THREE from "three"
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js"
import { CameraRig, type PanelLayout } from "../camera/CameraRig.ts"
import { SECTIONS, type Section } from "../data/sections.ts"
import { createBirds } from "./ambient/birds.ts"
import { createClouds } from "./ambient/clouds.ts"
import { createTrees } from "./ambient/trees.ts"
import { createBalloon, createSailboat, createSummitFlag } from "./ambient/visitors.ts"
import { createIsland } from "./island.ts"
import { createLabels } from "./labels.ts"
import { createCave } from "./landmarks/cave.ts"
import { createLandmark } from "./landmarks/index.ts"
import { createLights, daylightAt, LiveLight, type Daylight } from "./lighting.ts"
import { intersectTerrain, partAt, spotOnRay, type IslandPart } from "./picking.ts"
import { createProjectObjects } from "./projects/index.ts"
import type { Quality } from "./quality.ts"
import { LOOKS, sunHour, type Season } from "./seasons.ts"
import { setNight, setRoofSnow } from "./shared.ts"
import { createSky } from "./sky.ts"
import { createWater } from "./water.ts"
import { createWeather } from "./weather.ts"
import { angleDiff, damp } from "../utils/math.ts"

export interface WorldOptions {
  container: HTMLElement
  quality: Quality
  reducedMotion: boolean
  counts: Map<string, number>
  /** Entries on the Inside The Mountain page, shown on the cave door's label */
  insideCount: number
  /** `touch` holds the tapped point in client pixels when a finger did the choosing */
  onSelect(part: IslandPart, touch: { x: number; y: number } | null): void
  /** `point` is the pointer position in client pixels, or null when hovering nothing */
  onHover(part: IslandPart | null, point: { x: number; y: number } | null): void
}

export const partKey = (part: IslandPart | null) => (part === null || part.kind === "sea" ? null : part.kind === "valley" ? part.id : part.kind === "project" ? `project:${part.slug}` : part.kind)

/** Fresh snow starts this deep and settles to full depth over SETTLE_TIME seconds */
const FIRST_SNOW = 0.5
const SETTLE_TIME = 40

export class World {
  readonly rig: CameraRig
  private readonly renderer: THREE.WebGLRenderer
  private readonly labelRenderer = new CSS2DRenderer()
  private readonly scene = new THREE.Scene()
  private readonly camera: THREE.PerspectiveCamera
  private composer: EffectComposer | null = null
  private readonly timer = new THREE.Timer()
  private readonly updaters: ((dt: number, time: number) => void)[] = []
  private readonly island
  private readonly labels
  private readonly landmarks
  private readonly trees
  private readonly projects = createProjectObjects()
  private readonly lights
  private readonly sky = createSky()
  private readonly water
  private readonly clouds
  private readonly weather
  private readonly flag = createSummitFlag()
  private readonly fog = new THREE.Fog("#ffffff", 200, 720)
  /** The light right now, easing towards `daylight` */
  private readonly light = new LiveLight()
  private daylight: Daylight = daylightAt(12)
  private season: Season = "summer"
  /** How far the light has swung round to follow the camera, in radians */
  private turn = 0
  private settled = 1
  private roofSnow = 0
  private fresh = true
  private frames = 0
  /** The project object lit from outside the scene: by hovering its card, or by a link to it */
  private preview: string | null = null
  private selected: string | null = null
  /** Share of the width that the side panel covers, from the right */
  private covered = 0
  private readonly pointer = { x: 0, y: 0, pending: false, downX: 0, downY: 0, downAt: 0 }
  private hovered: string | null = null
  /** Index of the open valley, which keeps glowing while nothing else is hovered */
  private focused = -1
  private running = false
  private slowFrames = 0

  constructor(private readonly options: WorldOptions) {
    const { container, quality } = options

    this.renderer = new THREE.WebGLRenderer({ antialias: !quality.postprocessing, powerPreference: "high-performance" })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.maxPixelRatio))
    this.renderer.shadowMap.enabled = quality.shadowMapSize > 0
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.toneMapping = quality.postprocessing ? THREE.NoToneMapping : THREE.NeutralToneMapping
    container.appendChild(this.renderer.domElement)
    this.labelRenderer.domElement.className = "label-layer"
    container.appendChild(this.labelRenderer.domElement)

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.5, 1400)
    this.rig = new CameraRig(this.camera, this.renderer.domElement, options.reducedMotion)

    // Environment
    this.scene.fog = this.fog
    this.lights = createLights(quality.shadowMapSize)
    this.weather = createWeather(quality.flakes)
    this.scene.add(this.sky.mesh, this.lights.group, this.weather.points)

    const water = (this.water = createWater(quality.waterSegments))
    this.scene.add(water.mesh, ...water.extras)
    this.updaters.push((_dt, t) => water.update(t))

    // The island and everything on it
    this.island = createIsland(quality.terrainSegments)
    this.trees = createTrees(quality.trees)
    this.scene.add(this.island.mesh, this.trees.group, this.projects.group)
    this.updaters.push(this.projects.update)

    this.landmarks = [...SECTIONS.map(createLandmark), createCave()]
    for (const landmark of this.landmarks) {
      this.scene.add(landmark.group)
      this.updaters.push(landmark.update)
    }

    const clouds = (this.clouds = createClouds(quality.clouds))
    const birds = createBirds(quality.birds)
    const balloon = createBalloon()
    const boat = createSailboat()
    this.scene.add(clouds.group, birds.group, balloon.object, boat.object, this.flag.object)
    this.updaters.push(clouds.update, birds.update, balloon.update, boat.update, (_dt, t) => this.flag.update(t))
    // Put everything in its starting place, which reduced motion then keeps
    for (const update of this.updaters) update(0, 0)

    this.labels = createLabels(SECTIONS, options.counts, options.insideCount, {
      select: (part) => options.onSelect(part, null),
      hover: (part) => this.setHover(part, null),
    })
    this.scene.add(...this.labels.objects)

    if (quality.postprocessing) this.composer = this.createComposer()

    this.bindPointer()
    this.resize()
    new ResizeObserver(() => this.resize()).observe(container)
    document.addEventListener("visibilitychange", () => (document.hidden ? this.stop() : this.start()))
  }

  private createComposer(): EffectComposer {
    const composer = new EffectComposer(this.renderer, { multisampling: Math.min(4, this.renderer.capabilities.maxSamples) })
    composer.addPass(new RenderPass(this.scene, this.camera))
    composer.addPass(
      new EffectPass(
        this.camera,
        new BloomEffect({ luminanceThreshold: 0.9, luminanceSmoothing: 0.2, intensity: 0.7, mipmapBlur: true }),
        // A gentle tilt-shift blur at the top and bottom gives the "miniature diorama" look
        new TiltShiftEffect({ offset: 0.02, focusArea: 1.12, feather: 0.3 }),
        new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      ),
    )
    return composer
  }

  // ---------- Loop ----------

  start() {
    if (this.running) return
    this.running = true
    this.timer.update()
    this.renderer.setAnimationLoop(() => this.frame())
  }

  stop() {
    this.running = false
    this.renderer.setAnimationLoop(null)
  }

  private frame() {
    this.timer.update()
    const dt = Math.min(this.timer.getDelta(), 0.1)
    const time = this.timer.getElapsed()
    this.rig.update(dt)
    this.flag.face(this.rig.controls.azimuthAngle)
    if (!this.options.reducedMotion) for (const update of this.updaters) update(dt, time)
    this.updateAtmosphere(dt, time)
    this.projects.settle(dt)
    if (this.frames++ % 6 === 0) this.labels.arrange(this.camera, this.options.container.clientWidth, this.options.container.clientHeight, this.covered)
    if (this.pointer.pending) this.pickHover()

    if (this.composer) this.composer.render(dt)
    else this.renderer.render(this.scene, this.camera)
    this.labelRenderer.render(this.scene, this.camera)
    this.watchFrameRate(dt)
  }

  /** Ease the light, the weather and the ground towards the chosen time and season */
  private updateAtmosphere(dt: number, time: number) {
    const still = this.options.reducedMotion
    const jump = still || this.fresh
    this.fresh = false
    const { light } = this
    light.approach(this.daylight, jump ? 1 : damp(1.8, dt))
    this.turn += angleDiff(this.rig.controls.azimuthAngle, this.turn) * (jump ? 1 : damp(1.4, dt))

    this.lights.apply(light, this.turn)
    this.sky.apply(light, this.turn, this.camera.position, still ? 0 : time)
    this.fog.color.copy(light.skyHorizon)
    this.clouds.apply(light, this.camera.position.length())
    this.water.apply(light, this.camera.position.length())
    setNight(light.night)

    this.settled = still ? 1 : Math.min(1, this.settled + (dt * (1 - FIRST_SNOW)) / SETTLE_TIME)
    this.roofSnow += (LOOKS[this.season].roofSnow * this.settled - this.roofSnow) * (jump ? 1 : damp(1.6, dt))
    setRoofSnow(this.roofSnow)
    this.island.update(still ? 1 : dt, this.settled)
    this.trees.update(still ? 10 : dt)
    if (!still) {
      // Drawing-buffer pixels that one unit covers at distance 1
      const pixels = this.renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)))
      this.weather.update(dt, time, light.night, pixels)
    }
  }

  /** If the post-processing makes this device struggle, quietly switch it off */
  private watchFrameRate(dt: number) {
    if (!this.composer) return
    this.slowFrames = dt > 1 / 35 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1)
    if (this.slowFrames > 90) {
      this.composer.dispose()
      this.composer = null
      this.renderer.toneMapping = THREE.NeutralToneMapping
    }
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.options.container
    if (!w || !h) return
    this.camera.aspect = w / h
    // A wider lens in portrait keeps the island from feeling cramped on phones
    this.camera.fov = w < h ? 52 : 40
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
    this.composer?.setSize(w, h)
    this.labelRenderer.setSize(w, h)
  }

  // ---------- Pointer ----------

  private bindPointer() {
    const el = this.renderer.domElement
    el.addEventListener("pointermove", (e) => {
      this.pointer.x = e.clientX
      this.pointer.y = e.clientY
      this.pointer.pending = e.pointerType === "mouse" && e.buttons === 0
    })
    // A lifted finger also "leaves", but what it tapped should stay lit
    el.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && this.setHover(null, null))
    el.addEventListener("pointerdown", (e) => {
      Object.assign(this.pointer, { downX: e.clientX, downY: e.clientY, downAt: performance.now() })
      this.setHover(null, null)
    })
    el.addEventListener("pointerup", (e) => {
      // Only a short, still press counts as a click; anything else was a drag
      const moved = Math.hypot(e.clientX - this.pointer.downX, e.clientY - this.pointer.downY)
      if (moved > 6 || performance.now() - this.pointer.downAt > 450) return
      const part = this.partAtScreen(e.clientX, e.clientY)
      if (e.pointerType !== "mouse" && (part?.kind === "project" || part?.kind === "flag")) this.setHover(part, null)
      if (part && part.kind !== "sea") this.options.onSelect(part, e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY })
    })
  }

  private readonly raycaster = new THREE.Raycaster()

  private partAtScreen(clientX: number, clientY: number): IslandPart | null {
    const rect = this.renderer.domElement.getBoundingClientRect()
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
    this.raycaster.setFromCamera(ndc, this.camera)
    const { origin, direction } = this.raycaster.ray
    const hit = intersectTerrain(origin, direction)
    const ground = hit ? Math.hypot(hit.x - origin.x, hit.y - origin.y, hit.z - origin.z) : Infinity
    const spot = spotOnRay(origin, direction, ground)
    if (spot) return { kind: "project", slug: spot.project.slug }
    const [flag] = this.raycaster.intersectObject(this.flag.target)
    if (flag && flag.distance < ground) return { kind: "flag" }
    return hit ? partAt(hit.x, hit.z) : null
  }

  private pickHover() {
    this.pointer.pending = false
    const part = this.partAtScreen(this.pointer.x, this.pointer.y)
    this.setHover(part, { x: this.pointer.x, y: this.pointer.y })
  }

  private setHover(part: IslandPart | null, point: { x: number; y: number } | null) {
    const key = partKey(part)
    if (key !== this.hovered) {
      this.hovered = key
      this.refreshHighlight()
      this.labels.setHovered(key)
      this.renderer.domElement.style.cursor = key ? "pointer" : ""
    }
    this.options.onHover(key ? part : null, point)
  }

  private refreshHighlight() {
    const hoveredIndex = SECTIONS.findIndex((s) => s.id === this.hovered)
    // An open valley only keeps a hint of its colour, so it stays easy to see
    this.island.setHighlight(hoveredIndex >= 0 ? hoveredIndex : this.focused, hoveredIndex >= 0 && hoveredIndex !== this.focused ? 1 : 0.3)
    const pointed = this.hovered?.startsWith("project:") ? this.hovered.slice(8) : null
    const lit = pointed ?? this.preview ?? this.selected
    this.projects.setActive(lit)
    this.flag.setActive(this.hovered === "flag")
    // The preview card already names an object under the pointer
    this.labels.setTag(pointed ? null : lit)
  }

  // ---------- Public API used by main.ts ----------

  /** Set the time (clock hour, 0-24) and season; the island eases into them */
  setMoment(hour: number, season: Season) {
    this.daylight = daylightAt(sunHour(hour, season))
    if (season === this.season && !this.fresh) return
    this.settled = this.options.reducedMotion ? 1 : FIRST_SNOW
    this.season = season
    this.island.setSeason(LOOKS[season])
    this.trees.setSeason(season)
    this.weather.set(LOOKS[season].weather)
    for (const landmark of this.landmarks) landmark.setSeason?.(season)
  }

  /** Light up a project's object, e.g. while its card is hovered; null goes back to the linked one */
  previewProject(slug: string | null) {
    this.preview = slug
    this.refreshHighlight()
  }

  /** Going somewhere new: forget what was hovered or tapped, and note what the panel now covers */
  private moveOn(project: string | null, layout: PanelLayout) {
    this.selected = project
    this.preview = this.hovered = null
    this.labels.setHovered(null)
    this.covered = layout.right
  }

  focusSection(section: Section, layout: PanelLayout, project: string | null = null) {
    this.moveOn(project, layout)
    this.labels.setActive(section.id)
    this.focused = SECTIONS.indexOf(section)
    this.refreshHighlight()
    return this.rig.focusValley(section, layout)
  }

  focusOverview() {
    const layout: PanelLayout = { right: 0, bottom: 0 }
    this.moveOn(null, layout)
    this.labels.setActive(null)
    this.focused = -1
    this.refreshHighlight()
    return this.rig.overview(layout)
  }

  /** Highlight a valley from outside the scene, e.g. when hovering a dock button */
  previewSection(id: string | null) {
    this.hovered = id
    this.refreshHighlight()
    this.labels.setHovered(id)
  }
}
