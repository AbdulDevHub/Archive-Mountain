// Library views: sorting/search, the 2D grid, the 3D bookcase and its pinned 3D preview.

import { lib, profileUrl, progressOf } from "./library.js"
import { coverHTML, spineHTML, design, coverStyle } from "./covers.js"
import * as sfx from "./sfx.js"
import { escapeHtml, inline, formatDuration, readingMinutes } from "./story.js"
import { settings, save } from "./settings.js"
import { $, h, icon, timeAgo, naturalCompare, prefersReducedMotion } from "./ui.js"

let openBook = () => {}
export const setOpener = (fn) => (openBook = fn)

const view = { list: [], selected: null, rows: [], home: false }
export const currentList = () => view.list

/** The logo goes Home even with a library open; opening or reopening a library leaves it. */
export function showHome(on) {
  if (view.home === on) return false
  view.home = on
  renderLibrary()
  $("libMain").scrollTop = 0
  return true
}
export const isHome = () => view.home || !lib.stories.length

// ---------------------------------------------------------------------------
// Sorting and search
// ---------------------------------------------------------------------------

export function sortedStories(stories, { sort = settings.sort, dir = settings.sortDir, query = "" } = {}) {
  const q = query.trim().toLowerCase()
  const list = q ? stories.filter((s) => `${s.title} ${s.author} ${s.description}`.toLowerCase().includes(q)) : [...stories]
  const byName = (a, b) => naturalCompare(a.title, b.title) || naturalCompare(a.fileName, b.fileName)
  const sign = dir === "desc" ? -1 : 1
  if (sort === "words") list.sort((a, b) => sign * (a.wordCount - b.wordCount) || byName(a, b))
  else if (sort === "lastRead") {
    // Most recent first in the default direction; unread books always go last.
    const t = (s) => progressOf(s.id)?.lastRead || 0
    list.sort((a, b) => {
      const ta = t(a)
      const tb = t(b)
      if (!ta !== !tb) return ta ? -1 : 1
      return sign * (tb - ta) || byName(a, b)
    })
  } else list.sort((a, b) => sign * byName(a, b))
  return list
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

export function renderLibrary() {
  const loaded = lib.stories.length > 0
  const has = loaded && !view.home
  $("library").dataset.mode = has ? "books" : "home"
  syncHomeVideo()
  $("empty").hidden = has
  $("libTools").hidden = !has
  const back = $("backToLibBtn")
  back.hidden = !loaded || has
  if (loaded) back.querySelector("span").textContent = `Back To ${lib.name} (${lib.stories.length})`
  $("sortSelect").value = settings.sort
  $("sortDir").innerHTML = icon(settings.sortDir === "desc" ? "desc" : "asc")
  $("sortDir").title = settings.sortDir === "desc" ? "Descending" : "Ascending"
  $("viewGrid").setAttribute("aria-pressed", settings.view === "grid")
  $("viewShelf").setAttribute("aria-pressed", settings.view === "shelf")

  view.list = sortedStories(lib.stories, { query: $("search").value })
  $("noResults").hidden = !has || view.list.length > 0
  $("gridView").hidden = !has || settings.view !== "grid" || !view.list.length
  $("shelfView").hidden = !has || settings.view !== "shelf" || !view.list.length
  if (!has) return
  if (settings.view === "grid") renderGrid()
  else renderShelf()
}

// ---------------------------------------------------------------------------
// Home: the cottage scene behind the library, and three sample covers
// ---------------------------------------------------------------------------

/**
 * The scene plays behind the home screen and, softly dimmed by CSS, behind the shelves. It stops
 * while a book is open, since the reader plays its own scene.
 */
export function syncHomeVideo() {
  const video = $("homeVideo")
  const play = !$("library").inert && !$("library").hidden && !document.hidden && !matchMedia("(prefers-reduced-motion: reduce)").matches
  if (play) video.play().catch(() => {})
  else video.pause()
}
document.addEventListener("visibilitychange", () => syncHomeVideo())

// A green short story, a blue novelette and a red novella, like the chosen design (colour family by length).
const HOME_BOOKS = [
  { seed: 0 + 12 * 7, wordCount: 5000 },
  { seed: 1 + 12 * 5, wordCount: 12000 },
  { seed: 2 + 12 * 3, wordCount: 30000 },
]

/** Three tilted sample books beside the home panel: paper only, no words (owner's choice). */
export function renderHomeBooks() {
  $("homeBooks").innerHTML = HOME_BOOKS.map((b, i) => `<div class="hb hb-${i + 1}">${coverHTML({ title: "", author: "", ...b }, { bare: true })}</div>`).join("")
}

const statLine = (s) => `${s.wordCount.toLocaleString("en-US")} words · ${formatDuration(readingMinutes(s.wordCount))}`

function progressLine(s) {
  const p = progressOf(s.id)
  if (!p?.lastRead) return "Not started"
  if (p.finished) return `Finished · ${timeAgo(p.lastRead)}`
  return `${Math.round((p.pct || 0) * 100)}% · ${timeAgo(p.lastRead)}`
}

function renderGrid() {
  const grid = $("gridView")
  grid.replaceChildren(
    ...view.list.map((s) => {
      const p = progressOf(s.id)
      const card = h(
        `<article class="card" tabindex="0" data-id="${escapeHtml(s.id)}" aria-label="${escapeHtml(`${s.title} by ${s.author}`)}">` +
          // The page block sits under the cover; on hover the cover swings open a little to show it.
          `<div class="card-book"><div class="card-pages" aria-hidden="true"></div>${coverHTML(s)}</div>` +
          // The cover already carries the title and author, so the card shows only length and progress.
          `<div class="card-meta"><p>${statLine(s)}</p>` +
          `<div class="progress" title="${escapeHtml(progressLine(s))}"><i style="--p:${p?.finished ? 1 : p?.pct || 0}"></i></div>` +
          `<p>${escapeHtml(progressLine(s))}</p></div></article>`,
      )
      card.addEventListener("click", () => openBook(s, card.querySelector(".cover")))
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          openBook(s, card.querySelector(".cover"))
        }
      })
      return card
    }),
  )
}

// --- Bookcase ----------------------------------------------------------------

const GAP = 3
let lastPackWidth = 0

/** Room the pulled-out book's cover needs: it turns to face the room, so its full width plus a gap. */
const pushFor = (spineHeight) => Math.round(spineHeight * (2 / 3) + 10)

function renderShelf() {
  const bookcase = $("bookcase")
  const shelfH = parseFloat(getComputedStyle(bookcase).getPropertyValue("--shelf-h")) || 250
  // Each shelf keeps space free for one pulled-out book, so its neighbours can step aside.
  const width = bookcase.clientWidth - 32 - 12 - pushFor(shelfH) // padding + inner padding + room
  lastPackWidth = bookcase.clientWidth
  const rows = []
  let row = []
  let used = 0
  for (const s of view.list) {
    const w = design(s).thickness + GAP
    if (row.length && used + w > width) {
      rows.push(row)
      row = []
      used = 0
    }
    row.push(s)
    used += w
  }
  if (row.length) rows.push(row)
  view.rows = rows

  bookcase.replaceChildren(
    ...rows.map((r) => {
      const shelf = h('<div class="shelf"><div class="shelf-books"></div><div class="shelf-board"></div></div>')
      shelf.firstChild.append(...r.map(spineButton))
      // Leaving the shelf slides the pulled-out book back in; the preview keeps showing it.
      // (Per shelf, not per spine: a turned book's spine is edge-on, so the pointer is rarely on it.)
      shelf.firstChild.addEventListener("pointerleave", (e) => {
        if (e.pointerType === "touch") return
        clearTimeout(hoverTimer)
        hoverTarget = null
        retract()
      })
      return shelf
    }),
  )
  if (!view.selected || !view.list.includes(view.selected)) {
    const recent = sortedStories(view.list, { sort: "lastRead", dir: "asc" })[0]
    view.selected = progressOf(recent?.id)?.lastRead ? recent : view.list[0]
  }
  // The chosen book is shown in the preview; it only comes off the shelf on hover or keys.
  select(view.selected, { scroll: false, animate: !previewShown, pull: false })
}

let hoverTimer = 0
let hoverTarget = null
const lastPointer = { x: -1, y: -1 }

function spineButton(s) {
  const d = design(s)
  const b = h(
    `<button class="sb" data-id="${escapeHtml(s.id)}" style="--t:${d.thickness}px;--hs:${d.heightScale.toFixed(3)}" aria-label="${escapeHtml(`${s.title} by ${s.author}`)}" title="${escapeHtml(s.title)}">` +
      `${spineHTML(s)}</button>`,
  )
  // Hovering a spine pulls the book out and shows it in the preview; clicking opens it.
  // Only a mouse that really moved counts: after scrolling or arrow keys, Chrome reports the
  // spine that slid under a still cursor, which must not steal the keyboard's choice.
  b.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return
    const moved = e.screenX !== lastPointer.x || e.screenY !== lastPointer.y
    lastPointer.x = e.screenX
    lastPointer.y = e.screenY
    if (!moved || (view.selected === s && b.classList.contains("out")) || hoverTarget === s) return
    clearTimeout(hoverTimer)
    hoverTarget = s
    hoverTimer = setTimeout(() => {
      hoverTarget = null
      select(s, { scroll: false, preview: view.selected !== s })
    }, 70)
  })
  b.addEventListener("pointerleave", () => {
    clearTimeout(hoverTimer)
    hoverTarget = null
  })
  b.addEventListener("click", (e) => {
    clearTimeout(hoverTimer)
    // On touch screens the first tap stands in for hovering.
    if (e.pointerType === "touch" && view.selected !== s) return select(s, { scroll: false })
    if (view.selected !== s) select(s, { scroll: false, animate: false })
    openBook(s, null)
  })
  return b
}

/** Repack shelves when the bookcase width changes. */
export function onResize() {
  if (settings.view === "shelf" && !$("shelfView").hidden && Math.abs($("bookcase").clientWidth - lastPackWidth) > 2) renderShelf()
}

function spineOf(s) {
  return $("bookcase").querySelector(`.sb[data-id="${CSS.escape(s.id)}"]`)
}

/** Slides any pulled-out book back onto the shelf (its cover face goes once it has turned back). */
function retract() {
  $("bookcase")
    .querySelectorAll(".sb.out")
    .forEach((el) => {
      el.classList.remove("out")
      const face = el.querySelector(".sb-cover")
      if (face) setTimeout(() => !el.classList.contains("out") && face.remove(), 600)
    })
}

export function select(s, { scroll = true, animate = true, pull = true, preview = true } = {}) {
  if (!s) return
  const prev = view.selected
  view.selected = s
  retract()
  const spine = spineOf(s)
  if (spine && pull) {
    // The front cover only exists while a book is pulled out (one 3D face instead of hundreds);
    // a book pulled again while still turning back keeps its face.
    if (!spine.querySelector(".sb-cover")) spine.append(h(`<span class="sb-cover" aria-hidden="true">${coverHTML(s)}</span>`))
    spine.classList.add("out")
    // The books to its right slide over so the turned cover never lies across their spines.
    spine.parentElement.style.setProperty("--push", `${pushFor(spine.offsetHeight)}px`)
  }
  if (prev && prev !== s && animate) sfx.play("slide")
  if (scroll) spine?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" })
  // Keep keyboard focus on the selected spine so the focus ring and the selection never split.
  if (spine && document.activeElement?.classList?.contains("sb") && document.activeElement !== spine) spine.focus({ preventScroll: true })
  if (preview) renderPreview(s, { animate: animate && (prev !== s || !previewShown) })
}

// --- Preview -------------------------------------------------------------------

let previewShown = false
let previewSeq = 0

function renderPreview(s, { animate }) {
  const seq = ++previewSeq
  const d = design(s)
  const p = progressOf(s.id)
  const pv = $("preview")
  // Shorter series are smaller books; thickness follows the word count.
  const hgt = Math.round(350 * d.heightScale)
  const w = Math.round(hgt / 1.5)
  const pct = p?.finished ? 1 : p?.pct || 0
  const started = !!p?.lastRead
  pv.innerHTML =
    `<div class="pv-stage" id="pvStage"><div class="pv-float"><div class="b3d" id="pvBook" style="${coverStyle(s)};--w:${w}px;--h:${hgt}px;--d:${Math.round(d.thickness * 0.9)}px;--t:${d.thickness}px">` +
    `<div class="b3d-front">${coverHTML(s)}</div><div class="b3d-back" data-art="${d.artKey}"></div><div class="b3d-spine">${spineHTML(s)}</div>` +
    `<div class="b3d-edge"></div><div class="b3d-top"></div><div class="b3d-bottom"></div></div></div></div>` +
    `<div class="pv-info"><span class="pv-chip">${escapeHtml(d.series.name)}</span>` +
    `<h2 class="pv-title">${escapeHtml(s.title)}</h2>` +
    `<div class="pv-author"><span class="avatar" id="pvAvatar">${escapeHtml(initials(s.author))}</span><span>${escapeHtml(s.author)}</span></div>` +
    (s.description ? `<p class="pv-desc">${inline(s.description)}</p>` : "") +
    `<div class="pv-stats"><span>${s.wordCount.toLocaleString("en-US")} words</span><span>${formatDuration(readingMinutes(s.wordCount))} read</span>` +
    (s.chapters.length ? `<span>${s.chapters.length} ${s.chapters.length === 1 ? "chapter" : "chapters"}</span>` : "") +
    `</div><div class="pv-actions"><button class="btn btn-primary" id="pvRead">${icon("book")}<span>${started && !p.finished ? "Continue Reading" : p?.finished ? "Read Again" : "Start Reading"}</span></button>` +
    `<div class="pv-progress">${escapeHtml(progressLine(s))}<div class="progress"><i style="--p:${pct}"></i></div></div></div></div>`
  previewShown = true
  $("pvRead").addEventListener("click", () => openBook(s, null))
  setupBookDrag($("pvStage"), $("pvBook"), animate)
  profileUrl(s).then((url) => {
    if (!url || seq !== previewSeq) return
    $("pvAvatar").replaceWith(h(`<img class="avatar" alt="" src="${url}">`))
  })
}

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("")

const REST = { y: -28, x: 6 }

/** The preview book turns from its spine to its cover, and can be dragged around. */
function setupBookDrag(stage, book, animate) {
  const set = (y, x) => (book.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`)
  set(REST.y, REST.x)
  if (animate && !prefersReducedMotion()) {
    book.animate([{ transform: "rotateX(4deg) rotateY(92deg) translateZ(-40px)" }, { transform: `rotateX(${REST.x}deg) rotateY(${REST.y}deg)` }], {
      duration: 900,
      easing: "cubic-bezier(.16,.84,.24,1)",
    })
  }
  let start = null
  stage.addEventListener("pointerdown", (e) => {
    start = { x: e.clientX, y: e.clientY }
    stage.setPointerCapture(e.pointerId)
  })
  stage.addEventListener("pointermove", (e) => {
    if (!start) return
    const y = REST.y + (e.clientX - start.x) * 0.6
    const x = Math.max(-35, Math.min(35, REST.x - (e.clientY - start.y) * 0.3))
    set(y, x)
  })
  const end = () => {
    if (!start) return
    start = null
    const from = book.style.transform
    set(REST.y, REST.x)
    if (!prefersReducedMotion()) book.animate([{ transform: from }, { transform: book.style.transform }], { duration: 900, easing: "cubic-bezier(.2,.9,.25,1.15)" })
  }
  stage.addEventListener("pointerup", end)
  stage.addEventListener("pointercancel", end)
}

// --- Keyboard ------------------------------------------------------------------

export function libraryKey(e) {
  if (settings.view !== "shelf" || !view.selected || $("shelfView").hidden) return false
  const flat = view.list
  const i = flat.indexOf(view.selected)
  let next = null
  if (e.key === "ArrowRight") next = flat[Math.min(flat.length - 1, i + 1)]
  else if (e.key === "ArrowLeft") next = flat[Math.max(0, i - 1)]
  else if (e.key === "Home") next = flat[0]
  else if (e.key === "End") next = flat[flat.length - 1]
  else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
    const r = view.rows.findIndex((row) => row.includes(view.selected))
    const target = view.rows[r + (e.key === "ArrowUp" ? -1 : 1)]
    if (target) {
      const x = spineOf(view.selected).getBoundingClientRect().left
      next = target.reduce((best, s) => (Math.abs(spineOf(s).getBoundingClientRect().left - x) < Math.abs(spineOf(best).getBoundingClientRect().left - x) ? s : best), target[0])
    }
  } else if (e.key === "Enter") {
    openBook(view.selected, null)
    return true
  } else return false
  if (next && next !== view.selected) select(next)
  return true
}

export const selectedStory = () => view.selected
