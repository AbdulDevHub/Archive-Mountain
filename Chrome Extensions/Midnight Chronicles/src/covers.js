// Generated covers. Every cover is the same blueprint: a marbled paper (see marble.js) with gold
// veins, and the title set in gold carved capitals over it, sometimes on a framed plate. Only the
// paper and the words change per book.
// The series (by word count) picks the marbling technique and colour family; a hash of title|author picks the
// variant of the series colour family and every detail of the paper, so a story's cover is identical on every visit.
// Papers render on the GPU once and are cached in IndexedDB; the type is plain HTML on top, so
// changing a title or the type never redraws a paper. Markup carries `data-art` and the image
// is filled in when the element comes into view (watchArt).

import { escapeHtml } from "./story.js"
import { db } from "./db.js"
import { MARBLE_VERSION, GOLD, paletteFor, marbleRecipe, marbleQuality, renderMarble } from "./marble.js"

export const SERIES = [
  { id: "short", name: "Short Story", max: 7500, pattern: "agate", height: [0.78, 0.86] },
  { id: "novelette", name: "Novelette", max: 17500, pattern: "flow", height: [0.84, 0.92] },
  { id: "novella", name: "Novella", max: 40000, pattern: "tide", height: [0.88, 0.96] },
  { id: "novel", name: "Novel", max: Infinity, pattern: "whorl", height: [0.93, 1] },
]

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

/**
 * Title size in container units (cqw): the longest word must fit the width, and the whole title
 * should fit in about four lines. Spaced carved capitals run about 0.8em per letter.
 */
function titleSize(title, plate) {
  const words = title.split(/\s+/).filter(Boolean)
  const longest = Math.max(4, ...words.map((w) => w.length))
  const width = plate ? 66 : 80
  const byWord = width / (longest * 0.8)
  const byArea = Math.sqrt((width * (plate ? 46 : 60)) / (Math.max(6, title.length) * 0.8 * 1.15))
  return Math.max(5.5, Math.min(plate ? 11.5 : 14, byWord, byArea)).toFixed(2)
}

/** Everything needed to draw a story's cover and spine. Cached on the story object. */
export function design(story) {
  if (story._design) return story._design
  const series = seriesFor(story.wordCount)
  const seed = story.seed ?? hash(`${story.title.toLowerCase()}|${story.author.toLowerCase()}`)
  const palette = paletteFor(seed, series.pattern).c
  const r = rng(seed ^ 0x9e3779b9)
  // Spine thickness follows length clearly: 1k words ≈ 14px, 10k ≈ 36px, 40k ≈ 68px, 80k ≈ 96px.
  const t = Math.min(1, Math.max(0, (story.wordCount - 1000) / 79000))
  const thickness = Math.round(14 + 82 * Math.pow(t, 0.6))
  const heightScale = series.height[0] + r() * (series.height[1] - series.height[0])
  const plate = r() < 0.34 // about a third of the covers set the title on a framed plate
  const artKey = `${MARBLE_VERSION}|${seed}|${series.pattern}`
  registry.set(artKey, { seed, pattern: series.pattern })
  const vars = {
    base: palette[0],
    paper: palette[3],
    ink: palette[0],
    accent: palette[3],
    leather: palette[1],
    gilt: GOLD,
    title: GOLD,
    ts: `${titleSize(story.title, plate)}cqw`,
  }
  story._design = { series, seed, palette, thickness, heightScale, plate, artKey, vars, spineX: Math.round(r() * 100) }
  return story._design
}

// Short linking words set small on their own line, as on the chosen covers ("ECHOES / in the / RAIN").
const MINOR = new Set(["a", "an", "the", "of", "in", "at", "and", "to", "for", "on", "by", "with", "from", "or", "&"])

/** Title markup: runs of main words and runs of small linking words, each on its own line. */
export function titleHTML(title) {
  const words = title.split(/\s+/).filter(Boolean)
  if (words.length < 2) return escapeHtml(title)
  const runs = []
  for (const w of words) {
    const minor = MINOR.has(w.toLowerCase())
    const last = runs[runs.length - 1]
    if (last && last.minor === minor) last.words.push(w)
    else runs.push({ minor, words: [w] })
  }
  if (runs.every((x) => !x.minor)) return escapeHtml(title)
  return runs.map((x) => `<span class="${x.minor ? "t-minor" : "t-major"}">${escapeHtml(x.words.join(" "))}</span>`).join(" ")
}

export const coverStyle = (story) =>
  Object.entries(design(story).vars)
    .map(([k, v]) => `--${k}:${v}`)
    .join(";")

/**
 * Front cover markup: the paper, then the title (and author) in gold on top.
 * `large` asks for a paper image big enough for a full reader page; `bare` leaves the words off.
 */
export function coverHTML(story, { large = false, bare = false } = {}) {
  const d = design(story)
  const words = bare
    ? ""
    : `<div class="cover-face"><div class="cover-plate"><h3 class="cover-title">${titleHTML(story.title)}</h3></div>` +
      `<p class="cover-author">${escapeHtml(story.author)}</p></div>`
  return (
    `<div class="cover cover--${d.series.id}${d.plate ? " cover--plate" : ""}" style="${coverStyle(story)}">` +
    `<img class="cover-art" alt="" decoding="async" data-art="${d.artKey}"${large ? ' data-size="l"' : bare ? ' data-size="b"' : ""}>` +
    words +
    `<span class="cover-sheen" aria-hidden="true"></span></div>`
  )
}

/** A long author name keeps its last word and shortens the rest, as on real spines: "A. C. Doyle". */
export function spineAuthor(author) {
  const names = author.split(/\s+/)
  const suffix = names.length > 2 && /^(jr|sr|[ivx]+)\.?$/i.test(names.at(-1)) ? names.splice(-1) : []
  if (author.length <= 11 || names.length < 2 || author === "Unknown author") return author
  const initials = names.slice(0, -1).map((n) => (n.includes(".") ? n : `${[...n][0]}.`))
  return [...initials, names.at(-1), ...suffix].join(" ")
}

/** Spine markup: the marbled paper wraps round; title and author sit on dark gilt-edged labels. */
export function spineHTML(story) {
  const d = design(story)
  // A long title takes two lines when the book is thick enough for them
  const twoLines = story.title.length > 18 && d.thickness >= 44
  const line = twoLines ? Math.ceil(story.title.length / 2) + 3 : Math.max(4, story.title.length)
  return (
    `<div class="spine spine--marble spine--${d.series.id}${twoLines ? " spine--two" : ""}" data-art="${d.artKey}" style="${coverStyle(story)};--tl:${line};--sx:${d.spineX}%">` +
    `<span class="spine-label"><span class="spine-title">${escapeHtml(story.title)}</span></span>` +
    `<span class="spine-author">${escapeHtml(spineAuthor(story.author))}</span>` +
    `</div>`
  )
}

// ---------------------------------------------------------------------------
// Paper images
// ---------------------------------------------------------------------------

// Sizes: "s" for shelves, grid and preview, "l" for a full page in the reader, and "b" for a
// bare paper with no title (the home samples), drawn without the calm title pool.
const SIZES = { s: [380, 570], l: [760, 1140], b: [380, 570] }
const POOL = { s: 0.86, l: 1, b: 0 }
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
    blob = await renderMarble(marbleRecipe(spec.seed, spec.pattern, { pool: POOL[size] }), ...SIZES[size])
    if (blob) db.put("covers", blob, cacheKey)
  }
  if (!blob) return null
  const url = URL.createObjectURL(blob)
  ready.set(`${key}|${size}`, url)
  return url
}

const sizeOf = (el) => (el.dataset.size in SIZES ? el.dataset.size : "s")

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
