/**
 * Builds the island mesh from the pure terrain functions: a displaced grid,
 * split into separate triangles so every face gets one flat colour (the
 * low-poly look). A shader patch then paints what should not follow the
 * triangles: the beach, the snow, the season's grass and the glow on hover.
 */
import * as THREE from "three"
import { SECTIONS } from "../data/sections.ts"
import { angleDiff, damp, mulberry32, smoothstep } from "../utils/math.ts"
import type { SeasonLook } from "./seasons.ts"
import { coastRadius, heightAt, ISLAND_RADIUS, SNOW_LINE, valleyAt } from "./terrain.ts"

const PALETTE = {
  alpine: new THREE.Color("#93b47c"),
  rock: new THREE.Color("#a59789"),
  darkRock: new THREE.Color("#857a70"),
}
const GRASS = SECTIONS.map((s) => new THREE.Color(s.grass))

/** Per-face pseudo-random brightness jitter, so neighbouring faces read as facets */
function jitter(x: number, z: number): number {
  const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453
  return (h - Math.floor(h) - 0.5) * 0.07
}

/** Soft blend of the valley grasses by direction, fading to alpine grass near the peak */
function grassAt(x: number, z: number, target: THREE.Color): THREE.Color {
  const theta = Math.atan2(z, x)
  target.setRGB(0, 0, 0)
  let total = 0
  SECTIONS.forEach((s, i) => {
    const d = angleDiff(theta, s.angle) / 0.47
    const w = Math.exp(-d * d)
    target.r += GRASS[i].r * w
    target.g += GRASS[i].g * w
    target.b += GRASS[i].b * w
    total += w
  })
  target.multiplyScalar(1 / total)
  const t = Math.hypot(x, z) / coastRadius(theta)
  return target.lerp(PALETTE.alpine, 1 - smoothstep(0.2, 0.45, t))
}

const scratch = new THREE.Color()

/** Grass or rock for one face. Returns how grassy it is, 0-1. */
function groundColor(x: number, y: number, z: number, slope: number, out: THREE.Color): number {
  grassAt(x, z, out)
  const rockiness = Math.max(smoothstep(0.32, 0.55, slope), smoothstep(SNOW_LINE - 8, SNOW_LINE - 1, y))
  out.lerp(slope > 0.6 ? PALETTE.darkRock : PALETTE.rock, rockiness)
  const j = jitter(x, z)
  out.setRGB(out.r + j, out.g + j, out.b + j)
  return 1 - rockiness
}

const GROUND_HEADER = /* glsl */ `
  uniform vec3 uGlowColor, uGrass;
  uniform float uGlowStrength, uGrassMix, uSnowLine, uGroundSnow;
  varying float vGlow;
  varying vec3 vIsland;
  varying vec3 vGround; // grassiness, brightness jitter, slope

  float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
  }
`

const GROUND_COLOR = /* glsl */ `
  float broad = noise2(vIsland.xz * 0.21) * 0.65 + noise2(vIsland.xz * 0.47 + 7.0) * 0.35;
  float fine = noise2(vIsland.xz * 1.3 + 3.0);
  vec3 ground = diffuseColor.rgb;
  ground = mix(ground, uGrass * (0.55 + dot(ground, vec3(0.3, 0.6, 0.1))), vGround.x * uGrassMix);

  // Beach: a wandering edge between grass and sand, damp near the water
  float shore = vIsland.y + (broad - 0.5) * 1.3 + (fine - 0.5) * 0.45;
  vec3 sand = mix(vec3(0.69, 0.52, 0.24), vec3(0.89, 0.72, 0.37), smoothstep(0.05, 0.45, shore)) + vGround.y * 0.6;
  sand = mix(sand, vec3(0.05, 0.35, 0.48), smoothstep(-0.4, -2.5, vIsland.y));
  float land = smoothstep(0.9, 1.25, shore);
  ground = mix(sand, ground, land);

  // Snow: a cap that reaches down the mountain, and in winter drifts over the low ground
  float level = vIsland.y + (broad - 0.5) * 9.0 + (fine - 0.5) * 2.2;
  float cap = smoothstep(uSnowLine - 0.35, uSnowLine + 0.35, level) * (1.0 - smoothstep(0.55, 0.68, vGround.z + (fine - 0.5) * 0.12));
  float drift = broad * 0.75 + fine * 0.25;
  float low = smoothstep(1.0 - uGroundSnow, 1.07 - uGroundSnow, drift + 0.12) * land * (1.0 - smoothstep(0.35, 0.5, vGround.z)) * step(0.01, uGroundSnow);
  diffuseColor.rgb = mix(ground, vec3(0.82, 0.87, 0.94) + vGround.y * 1.1, max(cap, low));
`

/** The grid is square; keep only the round part around the island so no corners show through the sea */
function dropFarTriangles(geometry: THREE.BufferGeometry, radius: number): THREE.BufferGeometry {
  const src = geometry.attributes.position.array
  const kept: number[] = []
  for (let i = 0; i < src.length; i += 9) {
    const cx = (src[i] + src[i + 3] + src[i + 6]) / 3
    const cz = (src[i + 2] + src[i + 5] + src[i + 8]) / 3
    if (Math.hypot(cx, cz) < radius) for (let k = 0; k < 9; k++) kept.push(src[i + k])
  }
  geometry.dispose()
  const result = new THREE.BufferGeometry()
  result.setAttribute("position", new THREE.Float32BufferAttribute(kept, 3))
  return result
}

export interface IslandMesh {
  mesh: THREE.Mesh
  /** Index into SECTIONS to glow, or -1 for none; `strength` 0-1 */
  setHighlight(index: number, strength?: number): void
  /** Ease towards a season's grass and snow; `settled` (0-1) lets fallen snow build up */
  setSeason(look: SeasonLook): void
  update(dt: number, settled: number): void
}

export function createIsland(segments: number): IslandMesh {
  const size = ISLAND_RADIUS * 2.6
  const grid = new THREE.PlaneGeometry(size, size, segments, segments)
  grid.rotateX(-Math.PI / 2)
  const positions = grid.attributes.position as THREE.BufferAttribute
  const cell = size / segments
  const rand = mulberry32(17)
  for (let i = 0; i < positions.count; i++) {
    // Nudge every point off the grid, so the triangles don't line up in rows
    positions.setX(i, positions.getX(i) + (rand() - 0.5) * cell * 0.62)
    positions.setZ(i, positions.getZ(i) + (rand() - 0.5) * cell * 0.62)
    positions.setY(i, heightAt(positions.getX(i), positions.getZ(i)))
  }

  const geometry = dropFarTriangles(grid.toNonIndexed(), ISLAND_RADIUS * 1.5)
  grid.dispose()
  geometry.computeVertexNormals()

  const pos = geometry.attributes.position as THREE.BufferAttribute
  const normal = geometry.attributes.normal as THREE.BufferAttribute
  const colors = new Float32Array(pos.count * 3)
  const sectionIndex = new Float32Array(pos.count)
  const sectionWeight = new Float32Array(pos.count)
  const ground = new Float32Array(pos.count * 3)

  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3
    const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3
    const slope = 1 - normal.getY(i)
    const grassy = groundColor(cx, cy, cz, slope, scratch)
    const valley = valleyAt(cx, cz)
    const weight = cy > -0.5 ? smoothstep(0.15, 0.7, valley.strength) : 0
    for (let k = 0; k < 3; k++) {
      colors.set([scratch.r, scratch.g, scratch.b], (i + k) * 3)
      sectionIndex[i + k] = valley.index
      sectionWeight[i + k] = weight
      ground.set([grassy, jitter(cx, cz), slope], (i + k) * 3)
    }
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute("aGround", new THREE.BufferAttribute(ground, 3))
  geometry.setAttribute("aSection", new THREE.BufferAttribute(sectionIndex, 1))
  geometry.setAttribute("aSectionWeight", new THREE.BufferAttribute(sectionWeight, 1))

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0 })
  const uniforms = {
    uHighlight: { value: -1 },
    uGlowColor: { value: new THREE.Color() },
    uGlowStrength: { value: 0 },
    uGrass: { value: new THREE.Color() },
    uGrassMix: { value: 0 },
    uSnowLine: { value: SNOW_LINE },
    uGroundSnow: { value: 0 },
  }
  // Inject our paint into three's standard shader instead of writing a whole new one
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float aSection;\nattribute float aSectionWeight;\nattribute vec3 aGround;\nuniform float uHighlight;\nvarying float vGlow;\nvarying vec3 vIsland;\nvarying vec3 vGround;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvGlow = abs(aSection - uHighlight) < 0.5 ? aSectionWeight : 0.0;\nvIsland = position;\nvGround = aGround;",
      )
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n" + GROUND_HEADER)
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + GROUND_COLOR)
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlowColor * vGlow * uGlowStrength;",
      )
  }

  const mesh = new THREE.Mesh(geometry, material)
  mesh.receiveShadow = true
  mesh.castShadow = true
  mesh.name = "island"

  let target = -1
  let glowGoal = 0
  let season: SeasonLook | null = null
  let first = true
  const grassGoal = new THREE.Color()
  return {
    mesh,
    setSeason(look) {
      season = look
      grassGoal.set(look.grass)
    },
    setHighlight(index, strength = 1) {
      target = index
      glowGoal = 0.085 * strength
      if (index >= 0) {
        uniforms.uHighlight.value = index
        uniforms.uGlowColor.value.set(SECTIONS[index].accent)
      }
    },
    update(dt, settled) {
      if (season) {
        const k = first ? 1 : damp(1.6, dt)
        first = false
        uniforms.uGrass.value.lerp(grassGoal, k)
        uniforms.uGrassMix.value += (season.grassMix - uniforms.uGrassMix.value) * k
        uniforms.uSnowLine.value += (season.snowLine - uniforms.uSnowLine.value) * k
        uniforms.uGroundSnow.value += (season.groundSnow * settled - uniforms.uGroundSnow.value) * k
      }
      // Fade the glow in and out rather than snapping
      const goal = target >= 0 ? glowGoal : 0
      const u = uniforms.uGlowStrength
      u.value += (goal - u.value) * Math.min(1, dt * 8)
      if (target < 0 && u.value < 0.003) uniforms.uHighlight.value = -1
    },
  }
}
