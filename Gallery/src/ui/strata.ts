/**
 * Low-poly SVG terrain for the Inside The Mountain page: the peak at the top and
 * the jagged edge where each layer of rock meets the one above it. Seeded, so
 * every build draws the same mountain. Pure strings, no DOM.
 */
import { lerp, mulberry32 } from "../utils/math.ts"

export interface FacetOptions {
  id: string
  width: number
  height: number
  columns: number
  rows: number
  /** Facets are shaded between these two; `base` is the flat colour they fade into */
  light: string
  dark: string
  base: string
  /** Height of the ridge at x, as a fraction of the width: 0 is the top of the drawing, 1 the bottom */
  ridge(u: number, random: () => number): number
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

function mix(a: string, b: string, t: number): string {
  const [from, to] = [channels(a), channels(b)]
  return "#" + from.map((v, i) => Math.round(lerp(v, to[i], t)).toString(16).padStart(2, "0")).join("")
}

export function facetsSvg({ id, width, height, columns, rows, light, dark, base, ridge }: FacetOptions): string {
  let seed = 7
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0
  const random = mulberry32(seed)

  const grid = Array.from({ length: columns + 1 }, (_, c) => {
    const u = c / columns
    const top = ridge(u, random) * height
    return Array.from({ length: rows + 1 }, (_, r) => {
      const edge = c === 0 || c === columns
      const inner = r > 0 && r < rows
      return {
        x: Math.round((u + (edge ? 0 : ((random() - 0.5) * 0.7) / columns)) * width),
        y: Math.round(lerp(top, height, r / rows) + (inner ? ((random() - 0.5) * (height - top) * 0.5) / rows : 0)),
      }
    })
  })

  type Point = { x: number; y: number }
  const triangle = (a: Point, b: Point, c: Point) => {
    // Facets leaning left catch the light, facets leaning right fall into shade
    const lean = (b.y - a.y) / (Math.abs(b.x - a.x) + 1)
    const shade = Math.min(1, Math.max(0, 0.45 + lean * 0.55 + (random() - 0.5) * 0.5))
    const fill = mix(light, dark, shade)
    return `<path d="M${a.x} ${a.y} ${b.x} ${b.y} ${c.x} ${c.y}Z" fill="${fill}" stroke="${fill}"/>`
  }

  let facets = ""
  for (let c = 0; c < columns; c++) {
    for (let r = 0; r < rows; r++) {
      const [a, b, d, e] = [grid[c][r], grid[c + 1][r], grid[c][r + 1], grid[c + 1][r + 1]]
      facets += (c + r) % 2 ? triangle(a, b, d) + triangle(d, e, b) : triangle(a, b, e) + triangle(a, e, d)
    }
  }
  const outline = grid.map((column) => `${column[0].x} ${column[0].y}`).join(" ")

  return `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="fade-${id}" x2="0" y2="1"><stop offset="0.35" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
      <mask id="mask-${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="url(#fade-${id})"/></mask>
    </defs>
    <path d="M${outline} ${width} ${height} 0 ${height}Z" fill="${base}"/>
    <g mask="url(#mask-${id})">${facets}</g>
  </svg>`
}
