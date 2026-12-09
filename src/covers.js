// Generated covers. Four series chosen by word count; within a series the title+author hash picks a
// colourway and seeds the artwork, so a story's cover is identical on every visit with nothing stored.

import { escapeHtml } from "./story.js"

export const SERIES = [
  { id: "pocket", name: "Short Story", max: 7500 },
  { id: "meridian", name: "Novelette", max: 17500 },
  { id: "tessellate", name: "Novella", max: 40000 },
  { id: "nocturne", name: "Novel", max: Infinity },
]

const COLOURWAYS = {
  pocket: [
    { bg: "#E9542F", fg: "#FFF4E6", a1: "#FFD166", a2: "#7A1E12" },
    { bg: "#2B59C3", fg: "#F5F1E6", a1: "#F2C14E", a2: "#0F2A6B" },
    { bg: "#F2E8D5", fg: "#1E1B18", a1: "#D1495B", a2: "#2E4057" },
    { bg: "#1F6E5A", fg: "#F3EEDF", a1: "#F4A259", a2: "#0C3B30" },
    { bg: "#F4C430", fg: "#1E1B18", a1: "#C0392B", a2: "#3D2B1F" },
    { bg: "#6B4E9B", fg: "#F7F1FF", a1: "#F7A1C4", a2: "#2D1B4E" },
  ],
  meridian: [
    { bg: "#0E2A47", fg: "#EAF2F8", a1: "#5BC0EB", a2: "#FDE74C" },
    { bg: "#F3EFE6", fg: "#14213D", a1: "#FCA311", a2: "#14213D" },
    { bg: "#3A0F1F", fg: "#FBE9E7", a1: "#FF6B6B", a2: "#FFD6A5" },
    { bg: "#DDE8D5", fg: "#203A2C", a1: "#2F6B4F", a2: "#E07A5F" },
    { bg: "#141414", fg: "#F5F5F5", a1: "#E4572E", a2: "#A8DADC" },
    { bg: "#E8D5C4", fg: "#3B2A20", a1: "#9C4A1A", a2: "#2F4858" },
  ],
  tessellate: [
    { bg: "#F1E9DA", fg: "#1D1D1B", a1: "#E63946", a2: "#1D3557", a3: "#F4A261" },
    { bg: "#264653", fg: "#F8F4E3", a1: "#E9C46A", a2: "#2A9D8F", a3: "#E76F51" },
    { bg: "#FAF3E0", fg: "#222222", a1: "#3D5A80", a2: "#EE6C4D", a3: "#98C1D9" },
    { bg: "#2D2A32", fg: "#F2EFE9", a1: "#F2A541", a2: "#C1666B", a3: "#4F6D7A" },
    { bg: "#E0F2E9", fg: "#1B3A2F", a1: "#CE6A85", a2: "#3D7068", a3: "#F5B841" },
    { bg: "#7D1D3F", fg: "#FBEFE7", a1: "#F4B860", a2: "#E8D7C3", a3: "#2E0F1C" },
  ],
  nocturne: [
    { bg: "#0B1A2E", fg: "#E9D9A6", a1: "#C8A250", a2: "#1C3354" },
    { bg: "#1A0F2E", fg: "#EED9A4", a1: "#C9A45C", a2: "#2E1C4A" },
    { bg: "#0F2A22", fg: "#E6D3A3", a1: "#BF9B4B", a2: "#1C4236" },
    { bg: "#2A0D12", fg: "#EBD5A2", a1: "#C79A4E", a2: "#48161F" },
    { bg: "#151515", fg: "#E8D8B0", a1: "#B9975B", a2: "#2A2A2A" },
    { bg: "#0A2C33", fg: "#EAD9A8", a1: "#C9A458", a2: "#154651" },
  ],
}

/** FNV-1a 32-bit. */
export function hash(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** mulberry32 PRNG: same seed, same sequence. */
export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const seriesFor = (words) => SERIES.find((s) => words < s.max)

/** Everything needed to draw a story's cover and spine. Cached on the story object. */
export function design(story) {
  if (story._design) return story._design
  const series = seriesFor(story.wordCount)
  const seed = hash(`${story.title.toLowerCase()}|${story.author.toLowerCase()}`)
  const ways = COLOURWAYS[series.id]
  const colours = ways[seed % ways.length]
  // Spine thickness grows with length: 1k words ≈ 20px, 80k ≈ 66px (sqrt keeps short ones visible).
  const t = Math.min(1, Math.max(0, (story.wordCount - 800) / 80000))
  const thickness = Math.round(20 + 46 * Math.sqrt(t))
  const heightScale = 0.86 + rng(seed ^ 0x9e3779b9)() * 0.14
  story._design = { series, seed, colours, thickness, heightScale }
  return story._design
}

const style = (c) => `--bg:${c.bg};--fg:${c.fg};--a1:${c.a1};--a2:${c.a2};--a3:${c.a3 || c.a1}`

// ---------------------------------------------------------------------------
// Artwork (SVG, viewBox 200×300)
// ---------------------------------------------------------------------------

const f = (n) => Math.round(n * 10) / 10

function artPocket(r, c) {
  const cx = 40 + r() * 120
  const cy = 186 + r() * 34
  const radius = 56 + r() * 26
  const rings = []
  for (let i = 0, rr = radius; rr > 10; i++, rr -= 11 + (i % 2) * 3) {
    rings.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rr)}" fill="${i % 2 ? c.bg : c.a1}"/>`)
  }
  const lines = []
  for (let y = 250, i = 0; y < 300; y += 7, i++) lines.push(`<rect x="0" y="${y}" width="200" height="${f(1.2 + i * 0.55)}" fill="${c.a2}"/>`)
  return `<rect width="200" height="300" fill="${c.bg}"/>${rings.join("")}<rect x="0" y="246" width="200" height="54" fill="${c.bg}"/>${lines.join("")}`
}

function artMeridian(r, c) {
  const phase = [r() * 6.28, r() * 6.28, r() * 6.28]
  const freq = [0.035 + r() * 0.02, 0.09 + r() * 0.04, 0.2 + r() * 0.05]
  const parts = []
  const base = 232
  for (let x = 14, i = 0; x <= 186; x += 5.5, i++) {
    const n = Math.sin(x * freq[0] + phase[0]) * 0.55 + Math.sin(x * freq[1] + phase[1]) * 0.3 + Math.sin(x * freq[2] + phase[2]) * 0.15
    const h = 30 + (n + 1) * 48
    parts.push(`<line x1="${f(x)}" y1="${base}" x2="${f(x)}" y2="${f(base - h)}" stroke="${c.a1}" stroke-width="2.2" stroke-linecap="round"/>`)
  }
  const sx = 30 + r() * 140
  return `<rect width="200" height="300" fill="${c.bg}"/>${parts.join("")}<circle cx="${f(sx)}" cy="${f(118 + r() * 10)}" r="9" fill="${c.a2}"/><rect x="14" y="${base + 6}" width="172" height="1.5" fill="${c.fg}" opacity=".5"/>`
}

function artTessellate(r, c) {
  const palette = [c.a1, c.a2, c.a3, c.fg]
  const tiles = []
  const s = 50
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * s
      const y = row * s
      const pick = () => palette[Math.floor(r() * palette.length)]
      let back = pick()
      let front = pick()
      if (front === back) front = c.bg
      if (r() < 0.22) back = c.bg
      const kind = Math.floor(r() * 5)
      const rot = Math.floor(r() * 4) * 90
      let shape = ""
      if (kind === 0) shape = `<path d="M0 0 H${s} A${s} ${s} 0 0 1 0 ${s} Z" fill="${front}"/>`
      else if (kind === 1) shape = `<path d="M0 ${s / 2} A${s / 2} ${s / 2} 0 0 1 ${s} ${s / 2} Z" fill="${front}"/>`
      else if (kind === 2) shape = `<circle cx="${s / 2}" cy="${s / 2}" r="${s / 2 - 5}" fill="${front}"/>`
      else if (kind === 3) shape = `<path d="M0 0 L${s} 0 L0 ${s} Z" fill="${front}"/>`
      else shape = `<rect x="0" y="0" width="${s}" height="${s / 2}" fill="${front}"/><circle cx="${s / 2}" cy="${s / 2}" r="${s / 4}" fill="${back}"/>`
      tiles.push(`<g transform="translate(${x} ${y}) rotate(${rot} ${s / 2} ${s / 2})"><rect width="${s}" height="${s}" fill="${back}"/>${shape}</g>`)
    }
  }
  return `<rect width="200" height="300" fill="${c.bg}"/>${tiles.join("")}`
}

function artNocturne(r, c) {
  const stars = []
  for (let i = 0; i < 8; i++) stars.push([28 + r() * 144, 30 + r() * 110])
  stars.sort((a, b) => a[0] - b[0])
  const path = stars.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join(" ")
  const dots = stars.map(([x, y], i) => `<circle cx="${f(x)}" cy="${f(y)}" r="${i % 3 === 0 ? 2.6 : 1.6}" fill="${c.fg}"/>`).join("")
  const dust = []
  for (let i = 0; i < 40; i++) dust.push(`<circle cx="${f(18 + r() * 164)}" cy="${f(18 + r() * 264)}" r="${f(0.3 + r() * 0.6)}" fill="${c.fg}" opacity="${f(0.25 + r() * 0.5)}"/>`)
  const arcs = []
  const cx = 100
  const cy = 300
  for (let i = 0; i < 5; i++) arcs.push(`<circle cx="${cx}" cy="${cy}" r="${70 + i * 16}" fill="none" stroke="${c.a1}" stroke-width="${i === 0 ? 1.2 : 0.6}" opacity="${f(0.9 - i * 0.14)}"/>`)
  return (
    `<rect width="200" height="300" fill="${c.bg}"/>` +
    `<radialGradient id="g" cx="50%" cy="20%" r="80%"><stop offset="0" stop-color="${c.a2}"/><stop offset="1" stop-color="${c.bg}"/></radialGradient><rect width="200" height="300" fill="url(#g)"/>` +
    dust.join("") +
    arcs.join("") +
    `<path d="${path}" fill="none" stroke="${c.a1}" stroke-width=".7" opacity=".8"/>${dots}` +
    `<rect x="9" y="9" width="182" height="282" fill="none" stroke="${c.a1}" stroke-width="1.2"/><rect x="13" y="13" width="174" height="274" fill="none" stroke="${c.a1}" stroke-width=".5"/>`
  )
}

const ART = { pocket: artPocket, meridian: artMeridian, tessellate: artTessellate, nocturne: artNocturne }

let gradientId = 0

export function coverArt(story) {
  const d = design(story)
  // Gradient ids must be unique per document, so the nocturne gradient is renamed per call.
  const id = `g${++gradientId}`
  const svg = ART[d.series.id](rng(d.seed), d.colours).replace(/id="g"/, `id="${id}"`).replace(/url\(#g\)/, `url(#${id})`)
  return `<svg class="cover-art" viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${svg}</svg>`
}

/** Front cover markup. Text scales with the cover through container query units. */
export function coverHTML(story) {
  const d = design(story)
  return (
    `<div class="cover cover--${d.series.id}" style="${style(d.colours)}">` +
    coverArt(story) +
    `<div class="cover-text">` +
    `<span class="cover-series">${escapeHtml(d.series.name)}</span>` +
    `<h3 class="cover-title">${escapeHtml(story.title)}</h3>` +
    `<p class="cover-author">${escapeHtml(story.author)}</p>` +
    `</div><span class="cover-sheen" aria-hidden="true"></span></div>`
  )
}

/** Spine markup (vertical title). */
export function spineHTML(story) {
  const d = design(story)
  return (
    `<div class="spine spine--${d.series.id}" style="${style(d.colours)};--tl:${Math.max(4, story.title.length)}">` +
    `<span class="spine-mark" aria-hidden="true"></span>` +
    `<span class="spine-title">${escapeHtml(story.title)}</span>` +
    `<span class="spine-author">${escapeHtml(story.author)}</span>` +
    `</div>`
  )
}

export const coverStyle = (story) => style(design(story).colours)
