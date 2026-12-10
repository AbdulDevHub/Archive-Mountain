// Generated covers: marbled papers (see marble.js) with a small serif title, like a press series.
// The series (by word count) picks the marbling technique; a hash of title|author picks the
// palette and every detail of the paper, so a story's cover is identical on every visit.
// Papers render on the GPU and are cached in IndexedDB; markup carries `data-art` and the image
// is filled in when the element comes into view (watchArt).

import { escapeHtml } from "./story.js"
import { db } from "./db.js"
import { MARBLE_VERSION, PALETTES, marbleRecipe, marbleQuality, renderMarble } from "./marble.js"

export const SERIES = [
  { id: "short", name: "Short Story", max: 7500, pattern: "rings", rules: 1, height: [0.78, 0.86] },
  { id: "novelette", name: "Novelette", max: 17500, pattern: "stone", rules: 2, height: [0.84, 0.92] },
  { id: "novella", name: "Novella", max: 40000, pattern: "nonpareil", rules: 3, height: [0.88, 0.96] },
  { id: "novel", name: "Novel", max: Infinity, pattern: "bouquet", rules: 4, height: [0.93, 1] },
]

const GILT = "#d9b66e"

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

const registry = new Map() // art key → { seed, pattern }

/** Everything needed to draw a story's cover and spine. Cached on the story object. */
export function design(story) {
  if (story._design) return story._design
  const series = seriesFor(story.wordCount)
  const seed = hash(`${story.title.toLowerCase()}|${story.author.toLowerCase()}`)
  const palette = PALETTES[seed % PALETTES.length].c
  const r = rng(seed ^ 0x9e3779b9)
  const light = series.pattern === "rings" // pale suminagashi paper: dark type, no shading
  // Spine thickness follows length clearly: 1k words ≈ 14px, 10k ≈ 36px, 40k ≈ 68px, 80k ≈ 96px.
  const t = Math.min(1, Math.max(0, (story.wordCount - 1000) / 79000))
  const thickness = Math.round(14 + 82 * Math.pow(t, 0.6))
  const heightScale = series.height[0] + r() * (series.height[1] - series.height[0])
  const spine = r() < 0.36 ? "marble" : "leather"
  const leather = light && r() < 0.5 ? palette[1] : palette[0]
  const artKey = `${MARBLE_VERSION}|${seed}|${series.pattern}`
  registry.set(artKey, { seed, pattern: series.pattern })
  const vars = {
    base: light ? palette[3] : palette[0],
    paper: palette[3],
    ink: palette[0],
    accent: palette[4],
    leather,
    gilt: GILT,
    title: light ? palette[0] : palette[3],
  }
  story._design = { series, seed, palette, thickness, heightScale, spine, light, artKey, vars, spineX: Math.round(r() * 100) }
  return story._design
}

export const coverStyle = (story) =>
  Object.entries(design(story).vars)
    .map(([k, v]) => `--${k}:${v}`)
    .join(";")

/**
 * Front cover markup. Text scales with the cover through container query units.
 * `large` asks for a paper image big enough for a full reader page.
 */
export function coverHTML(story, { large = false } = {}) {
  const d = design(story)
  return (
    `<div class="cover cover--${d.series.id}${d.light ? " cover--light" : ""}" style="${coverStyle(story)}">` +
    `<img class="cover-art" alt="" decoding="async" data-art="${d.artKey}"${large ? ' data-size="l"' : ""}>` +
    `<span class="cover-seal" aria-hidden="true"></span>` +
    `<div class="cover-text"><h3 class="cover-title">${escapeHtml(story.title)}</h3>` +
    `<p class="cover-author">${escapeHtml(story.author)}</p></div>` +
    `<span class="cover-sheen" aria-hidden="true"></span></div>`
  )
}

/** Spine markup: gilt type on leather, or a leather label on marbled paper. */
export function spineHTML(story) {
  const d = design(story)
  const art = d.spine === "marble" ? ` data-art="${d.artKey}"` : ""
  return (
    `<div class="spine spine--${d.spine} spine--${d.series.id}"${art} style="${coverStyle(story)};--tl:${Math.max(4, story.title.length)};--rules:${d.series.rules};--sx:${d.spineX}%">` +
    `<span class="spine-rules" aria-hidden="true"></span>` +
    `<span class="spine-label"><span class="spine-title">${escapeHtml(story.title)}</span></span>` +
    `<span class="spine-author">${escapeHtml(story.author)}</span>` +
    `<span class="spine-rules" aria-hidden="true"></span>` +
    `</div>`
  )
}

// ---------------------------------------------------------------------------
// Paper images
// ---------------------------------------------------------------------------

// Two sizes: "s" for shelves, grid and preview, "l" for a full page in the reader.
const SIZES = { s: [380, 570], l: [760, 1140] }
const urls = new Map() // art key|size → Promise<object URL | null>
const ready = new Map() // art key|size → object URL (already loaded)
const queue = [] // jobs waiting for the GPU; reader-sized papers jump the queue
let busy = false

/** The paper image for an art key, rendered (or read from the cache) one at a time. */
export function artUrl(key, size = "s") {
  const id = `${key}|${size}`
  if (!urls.has(id)) {
    urls.set(
      id,
      new Promise((resolve) => {
        const job = { id, run: () => loadArt(key, size), resolve }
        if (size === "l") queue.unshift(job)
        else queue.push(job)
        pump()
      }),
    )
  }
  return urls.get(id)
}

async function pump() {
  if (busy) return
  busy = true
  while (queue.length) {
    const job = queue.shift()
    const url = await job.run().catch(() => null)
    if (!url) urls.delete(job.id) // a failed render can be tried again later
    job.resolve(url)
  }
  busy = false
}

async function loadArt(key, size) {
  const spec = registry.get(key)
  if (!spec) return null
  const quality = marbleQuality()
  if (quality === "none") return null
  const cacheKey = `${key}|${size}|${quality}`
  let blob = await db.get("covers", cacheKey)
  if (!(blob instanceof Blob)) {
    blob = await renderMarble(marbleRecipe(spec.seed, spec.pattern), ...SIZES[size])
    if (blob) db.put("covers", blob, cacheKey)
  }
  if (!blob) return null
  const url = URL.createObjectURL(blob)
  ready.set(`${key}|${size}`, url)
  return url
}

const sizeOf = (el) => (el.dataset.size === "l" ? "l" : "s")

function applyArt(el, url) {
  if (el.tagName === "IMG") {
    el.src = url
    el.decode().then(
      () => el.classList.add("ready"),
      () => {},
    )
  } else {
    el.style.setProperty("--art", `url("${url}")`)
    el.classList.add("ready")
  }
}

/** Fills in paper images for every `[data-art]` element as it comes near the viewport. */
export function watchArt(root = document.body) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        io.unobserve(e.target)
        artUrl(e.target.dataset.art, sizeOf(e.target)).then((url) => url && applyArt(e.target, url))
      }
    },
    { rootMargin: "600px" },
  )
  const each = (node, fn) => {
    if (node.nodeType !== 1) return
    if (node.dataset.art) fn(node)
    node.querySelectorAll("[data-art]").forEach(fn)
  }
  const add = (el) => {
    const url = ready.get(`${el.dataset.art}|${sizeOf(el)}`)
    if (url) applyArt(el, url)
    else io.observe(el)
  }
  new MutationObserver((records) => {
    for (const m of records) {
      m.removedNodes.forEach((n) => each(n, (el) => io.unobserve(el)))
      m.addedNodes.forEach((n) => each(n, add))
    }
  }).observe(root, { childList: true, subtree: true })
  each(root, add)
}
