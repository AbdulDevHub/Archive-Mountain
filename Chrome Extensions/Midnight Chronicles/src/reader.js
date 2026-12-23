// The reader: an open book over the ambience video.
//
// Pagination: the whole story is laid out once in a hidden CSS multi-column flow (one column =
// one page; chapters use `break-before: column`). measure() reads where each page starts and
// ends; each visible page then renders only its own few blocks, shifted and clipped to match.
// That keeps page turns cheap even for 80k-word books (only ~4 pages of DOM are ever painted).
//
// Global page indices: 0 = nothing (left of the closed book), 1 = front cover, 2 = inside cover
// (author picture), 3 = title page, 4.. = flow columns, then the inside back cover (R.endAt) and
// the back cover (R.endAt + 1). A spread shows pages 2k (left) and 2k+1 (right), so the closed
// book shows its cover alone; a single page starts at 1. Progress is stored as a block index, so
// text size, theme or window changes never lose your place.

import { parseStory, escapeHtml, inline, formatDuration, readingMinutes } from "./story.js"
import { coverHTML, coverStyle, design } from "./covers.js"
import { readStoryText, profileUrl, saveProgress } from "./library.js"
import { db } from "./db.js"
import { settings, save } from "./settings.js"
import { $, closeVoicePanel, h, icon, prefersReducedMotion, toast } from "./ui.js"
import * as ambience from "./ambience.js"
import * as sfx from "./sfx.js"
import { rangeIn } from "./speech.js"

const GAP = 48
const TEXT0 = 4 // index of the first text page
const FONT_MIN = 14
const FONT_MAX = 26

const R = {
  open: false,
  story: null,
  book: null,
  pages: null, // { L, R, F, B }
  leaf: null,
  specials: {},
  spread: true,
  pw: 0,
  stride: 1,
  cols: 1,
  total: 3,
  endAt: Infinity, // inside back cover; the back cover follows it
  page: 0,
  going: null, // page a running turn will land on
  heading: null, // page the book is turning towards for the voice, which may take a few turns
  colInfo: [],
  blockFrags: [],
  blockHeights: [],
  blockHtml: [],
  blockCols: [],
  chapterCols: [],
  chapterColSet: new Set(),
  wordsBefore: [],
  flip: null,
  laidOut: false,
  size: "",
}

let onClose = () => {}
export const setOnClose = (fn) => (onClose = fn)
/** Listening (listen.js) hooks in here, so the reader works without it. */
let voice = { rendered() {}, relaid: () => null, clicked: () => false, key: () => false, closed() {} }
export const setVoice = (hooks) => (voice = hooks)
export const isOpen = () => R.open
export const state = R

// ---------------------------------------------------------------------------
// Open / close
// ---------------------------------------------------------------------------

let openSeq = 0

export async function openReader(story) {
  const seq = ++openSeq
  ambience.activate() // first, while the click still counts as a user gesture
  let text
  try {
    text = await readStoryText(story)
  } catch (error) {
    if (seq !== openSeq) return
    console.warn(error)
    toast(`Couldn't read “${story.fileName}”. It may have been moved.`)
    ambience.deactivate()
    return
  }
  const [book, picture, saved] = await Promise.all([parseStory(text, story.fileName), profileUrl(story), db.get("progress", story.id)])
  if (seq !== openSeq) return

  R.story = story
  R.book = book
  R.laidOut = false
  R.wordsBefore = []
  let acc = 0
  for (const b of book.blocks) {
    R.wordsBefore.push(acc)
    acc += b.words
  }
  R.totalWords = Math.max(1, acc)
  buildSpecials(story, book, picture)
  buildBook(book)

  const reader = $("reader")
  reader.dataset.page = settings.pageTheme
  $("rTitle").textContent = story.title
  $("rAuthor").textContent = story.author
  updateThemeButton()
  reader.hidden = false
  $("library").inert = true
  R.open = true
  wakeBars()

  // Order matters for big books: size variables and fonts first, then the story text goes into
  // the hidden flow, so it is laid out exactly once.
  layout()
  R.total = Infinity // front matter can show before the text is measured
  R.endAt = Infinity
  R.page = firstPage()
  await fontsReady()
  if (seq !== openSeq) return
  const startBlock = saved && !saved.finished && Number.isInteger(saved.block) ? saved.block : -1
  const startFrac = startBlock >= 0 ? saved.frac || 0 : 0
  // A new book rises into view shut on its cover and waits there; a started one opens at its place.
  const animate = startBlock < 0 && !prefersReducedMotion()
  if (animate) {
    // The cover animation runs on the compositor, so it stays smooth while the text is measured.
    openingAnimation()
    await nextFrame()
    if (seq !== openSeq) return
  } else {
    $("book").style.opacity = "0"
    sfx.play("open")
  }
  $("measure").innerHTML = R.blockHtml.join("")
  measure()
  R.laidOut = true
  buildToc()
  R.page = startBlock < 0 ? firstPage() : pageForBlock(startBlock, startFrac)
  if (!animate) {
    $("book").style.opacity = ""
    render()
    $("book").animate([{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }], { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" })
  } else if (!R.flip) render()
  else updateChrome()
  // Merely opening a finished book shouldn't mark it unfinished; the first page turn will.
  if (!saved?.finished) scheduleSave(0)
  $("stage").focus({ preventScroll: true })
}

export function closeReader() {
  openSeq++ // abandon an open that is still loading
  if (!R.open) return ambience.deactivate()
  voice.closed()
  R.heading = null
  endDrag()
  settleFlip()
  sfx.play("close")
  flushSave()
  ambience.deactivate()
  R.open = false
  $("toc").hidden = true
  $("ambPanel").hidden = true
  closeVoicePanel()
  $("rAmbBtn").setAttribute("aria-expanded", "false")
  $("reader").hidden = true
  $("library").inert = false
  $("book").replaceChildren()
  $("measure").replaceChildren()
  R.pages = null
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  onClose(R.story)
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

async function fontsReady() {
  const fs = settings.fontSize
  await Promise.all(
    [`${fs}px Literata`, `italic ${fs}px Literata`, `600 32px Cinzel`, `600 12px Inter`].map((f) => document.fonts.load(f).catch(() => null)),
  )
}

// ---------------------------------------------------------------------------
// Building the book
// ---------------------------------------------------------------------------

function buildSpecials(story, book, picture) {
  const d = design(story)
  const initials = story.author
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("")
  const portrait = picture ? `<img src="${picture}" alt="${escapeHtml(story.author)}">` : `<div class="monogram">${escapeHtml(initials || "?")}</div>`
  R.specials = {
    cover: coverHTML(story, { large: true }),
    // Marbled endpaper (the cover's paper) with a pasted-in card for the author.
    inside:
      `<div class="endpaper" data-art="${d.artKey}" data-size="l" style="${coverStyle(story)}"><div class="ep-card">${portrait}` +
      `<span class="ep-label">Written By</span><span class="ep-name">${escapeHtml(story.author)}</span></div></div>`,
    title:
      `<div class="titlepage"><span class="tp-series">${escapeHtml(d.series.name)}</span><h1>${escapeHtml(story.title)}</h1>` +
      `<div class="tp-orn" aria-hidden="true">✦ ✦ ✦</div><div class="tp-author">${escapeHtml(story.author)}</div>` +
      (story.description ? `<p class="tp-desc">${inline(story.description)}</p>` : "") +
      `<div class="tp-imprint">${book.wordCount.toLocaleString("en-US")} words, ${formatDuration(readingMinutes(book.wordCount))}<br>Midnight Chronicles</div></div>`,
    // Inside back cover: the same endpaper, with a card to close on.
    end:
      `<div class="endpaper endpaper--end" data-art="${d.artKey}" data-size="l" style="${coverStyle(story)}"><div class="ep-card">` +
      `<span class="ep-end">The End</span><span class="ep-name">${escapeHtml(story.title)}</span><span class="ep-label">${escapeHtml(story.author)}</span></div></div>`,
    // Back cover: the cover's paper, with the description on a framed plate if there is one.
    back:
      `<div class="backcover cover" style="${coverStyle(story)}"><img class="cover-art" alt="" decoding="async" data-art="${d.artKey}" data-size="l">` +
      (story.description ? `<div class="bc-plate"><p>${inline(story.description)}</p></div>` : "") +
      `<span class="bc-mark" aria-hidden="true">${escapeHtml(d.series.name)}</span><span class="cover-sheen" aria-hidden="true"></span></div>`,
  }
}

function makePage(cls) {
  const el = h(
    `<div class="pg ${cls}"><div class="pg-paper"></div><div class="pg-head"></div><div class="pg-body"><div class="pg-clip"><div class="flow flow--page"></div></div></div>` +
      `<div class="pg-special"></div><div class="pg-foot"></div><div class="pg-shade"></div><div class="pg-castbox"><div class="pg-cast"></div></div></div>`,
  )
  return {
    el,
    head: el.querySelector(".pg-head"),
    clip: el.querySelector(".pg-clip"),
    text: el.querySelector(".flow"),
    special: el.querySelector(".pg-special"),
    foot: el.querySelector(".pg-foot"),
    shade: el.querySelector(".pg-shade"),
    cast: el.querySelector(".pg-cast"),
    specialKind: "",
    col: -1,
  }
}

function buildBook(book) {
  R.blockHtml = book.blocks.map((b, i) => b.html.replace(/^<(\w+)/, `<$1 data-b="${i}"`))
  const bookEl = $("book")
  const L = makePage("pg-l")
  const Rp = makePage("pg-r")
  const F = makePage("face-front")
  const B = makePage("face-back")
  const leaf = h('<div class="leaf"></div>')
  leaf.append(F.el, B.el)
  bookEl.replaceChildren(h('<div class="board board-l"></div>'), h('<div class="board board-r"></div>'), L.el, Rp.el, leaf)
  bookEl.style.setProperty("--board", design(R.story).vars.leather)
  // One hidden multi-column flow holds the whole story; it is laid out (never painted) to find
  // where every page starts and ends.
  $("measure").replaceChildren()
  R.pages = { L, R: Rp, F, B }
  R.leaf = leaf
}

// ---------------------------------------------------------------------------
// Layout and measuring
// ---------------------------------------------------------------------------

function layout() {
  const stage = $("stage").getBoundingClientRect()
  const spread = stage.width >= 900
  const maxH = Math.max(320, stage.height - 132)
  const maxW = spread ? (stage.width - 150) / 2 : stage.width - 36
  const pw = Math.floor(Math.max(240, Math.min(maxW, maxH * 0.68)))
  const ph = Math.floor(Math.min(maxH, pw / 0.64))
  const padx = Math.round(Math.max(22, pw * 0.105))
  const padt = Math.round(Math.max(42, ph * 0.08))
  const tw = pw - 2 * padx
  const th = ph - 2 * padt
  const reader = $("reader")
  const vars = { pw, ph, bw: spread ? 2 * pw : pw, pr: spread ? pw : 0, padx, padt, padb: padt, tw, th, gap: GAP }
  for (const [k, v] of Object.entries(vars)) reader.style.setProperty(`--${k}`, `${v}px`)
  reader.style.setProperty("--fs", `${settings.fontSize}px`)
  $("book").classList.toggle("single", !spread)
  R.spread = spread
  R.pw = pw
  R.stride = tw + GAP
  R.size = `${stage.width}x${stage.height}`
}

/**
 * Reads every block's fragments from the hidden flow and records, per page (column): the first
 * and last block on it, how far into its first block the page starts (for paragraphs continued
 * from the previous page), where that block sits on the page, and where the text ends.
 */
function measure() {
  const flow = $("measure")
  const box = flow.getBoundingClientRect()
  const els = flow.children
  const cols = []
  const blockCols = new Array(els.length).fill(0)
  const frags = new Array(els.length) // per block: [[col, offset into block], ...]
  const heights = new Array(els.length).fill(0)
  const flowLineHeight = parseFloat(getComputedStyle(flow).lineHeight)
  const colOf = (x) => Math.max(0, Math.floor((x - box.left + 2) / R.stride))
  for (let i = 0; i < els.length; i++) {
    const rects = [...els[i].getClientRects()].filter((r) => r.height >= 1)
    // A block split across pages reports one fragment per page, but a fragment that continues
    // is stretched to the page bottom. Count its text lines per page instead, so the next page
    // knows exactly how far into the block it starts and this page clips after its last line.
    // Line height of this block (code blocks use a smaller font, so a smaller line).
    const lineHeight = rects.length > 1 ? parseFloat(getComputedStyle(els[i]).lineHeight) || flowLineHeight : flowLineHeight
    const lines = rects.length > 1 ? linesPerColumn(els[i], box, colOf, lineHeight) : null
    let before = 0
    rects.forEach((r, f) => {
      const col = colOf(r.left)
      const top = r.top - box.top
      const last = f === rects.length - 1
      const span = last ? r.height : (lines.get(col) || 0) * lineHeight
      if (f === 0) {
        blockCols[i] = col
        frags[i] = []
      }
      frags[i].push([col, before])
      let c = cols[col]
      if (!c) c = cols[col] = { start: i, offset: before, top, end: i, bottom: top + span }
      c.end = i
      c.bottom = Math.max(c.bottom, top + span)
      before += span
    })
    heights[i] = before
    if (!frags[i]) frags[i] = [[blockCols[i - 1] || 0, 0]]
    if (!rects.length && i) blockCols[i] = blockCols[i - 1]
  }
  // Defensive: a column with no fragments (shouldn't happen) shows as blank.
  for (let i = 0; i < cols.length; i++) cols[i] ||= { start: 0, end: -1, offset: 0, top: 0, bottom: 0 }
  R.colInfo = cols
  R.blockCols = blockCols
  R.blockFrags = frags
  R.blockHeights = heights
  R.cols = Math.max(1, cols.length)
  // The inside back cover sits on a right-hand page in a spread (after a blank if needed), so the
  // last leaf turns over onto the back cover.
  const after = TEXT0 + R.cols
  R.endAt = R.spread && after % 2 === 0 ? after + 1 : after
  R.total = R.endAt + (R.spread ? 3 : 2)
  R.chapterCols = R.book.chapters.map((c) => blockCols[c.block] ?? 0)
  R.chapterColSet = new Set(R.chapterCols)
  for (const p of Object.values(R.pages)) p.col = -1
}

/** Number of text lines a block has on each page (column), from its line boxes' tops. */
function linesPerColumn(el, box, colOf, lineHeight) {
  const range = document.createRange()
  range.selectNodeContents(el)
  const tops = new Map()
  for (const r of range.getClientRects()) {
    if (!r.width && !r.height) continue
    const col = colOf(r.left)
    if (!tops.has(col)) tops.set(col, [])
    tops.get(col).push(r.top - box.top)
  }
  const out = new Map()
  for (const [col, list] of tops) {
    list.sort((a, b) => a - b)
    let n = 1
    for (let k = 1; k < list.length; k++) if (list[k] - list[k - 1] > lineHeight * 0.5) n++
    out.set(col, n)
  }
  return out
}

/** Index of the block at the top of page `col` (it may have started on an earlier page). */
function blockAtCol(col) {
  const c = R.colInfo?.[col]
  return c ? c.start : 0
}

function chapterAtCol(col) {
  let found = null
  R.book.chapters.forEach((c, i) => {
    if (R.chapterCols[i] <= col) found = c
  })
  return found
}

const firstPage = () => (R.spread ? 0 : 1)
const lastPage = () => (!Number.isFinite(R.total) ? Infinity : R.spread ? R.total - 1 - ((R.total - 1) % 2) : R.total - 1)
const lastTextPage = () => TEXT0 + R.cols - 1
const norm = (p) => {
  const q = Math.max(firstPage(), Math.min(lastPage(), p))
  return R.spread ? q - (q % 2) : q
}
/** Where the book is shut on this page: "front" (on the cover), "back" (on the back cover) or "". */
function closedAt(page) {
  if (page <= 1) return "front"
  if (page > R.endAt) return "back"
  return ""
}
/** Page showing block `b`, `frac` of the way through it (so long paragraphs keep the exact line). */
function pageForBlock(b, frac = 0) {
  if (b < 0 || !R.blockFrags[b]) return norm(2) // just inside the cover
  const y = frac * R.blockHeights[b]
  let col = R.blockFrags[b][0][0]
  for (const [c, off] of R.blockFrags[b]) if (off <= y + 1) col = c
  return norm(col + TEXT0)
}

/** Where the first text page shown starts: a block and how far into it, or block -1 on the front matter. */
function anchor() {
  if (R.page < TEXT0) return { block: -1, frac: 0 }
  const c = R.colInfo[Math.min(R.page, lastTextPage()) - TEXT0]
  if (!c) return { block: -1, frac: 0 }
  const h = R.blockHeights[c.start] || 0
  return { block: c.start, frac: h > 0 ? Math.min(1, c.offset / h) : 0 }
}

// ---------------------------------------------------------------------------
// Rendering pages
// ---------------------------------------------------------------------------

function showPage(p, index, side) {
  p.el.classList.toggle("side-l", side === "l")
  p.el.classList.toggle("side-r", side === "r")
  p.el.classList.toggle("side-s", side === "s")
  const kind = kindOf(index)
  p.el.dataset.kind = kind
  if (kind === "flow") {
    const col = index - TEXT0
    if (p.col !== col) {
      // Render just this page's blocks, shifted so a continued paragraph lines up exactly as it
      // did in the hidden flow, and clipped where that page's text ended.
      const c = R.colInfo[col]
      p.text.innerHTML = c.end >= c.start ? R.blockHtml.slice(c.start, c.end + 1).join("") : ""
      p.text.style.transform = `translateY(${c.top - c.offset}px)`
      p.clip.style.height = `${Math.ceil(c.bottom) + 1}px`
      p.col = col
    }
    p.head.textContent = headFor(col, side)
    p.foot.textContent = String(col + 1)
  } else if (R.specials[kind] && p.specialKind !== kind) {
    p.special.innerHTML = R.specials[kind]
    p.specialKind = kind
  }
}

function kindOf(index) {
  if (index === "blank") return "blank"
  if (index <= 0) return "none"
  if (index === 1) return "cover"
  if (index === 2) return "inside"
  if (index === 3) return "title"
  if (index === R.endAt) return "end"
  if (index === R.endAt + 1) return "back"
  if (index > R.endAt) return "none"
  return index - TEXT0 >= R.cols ? "blank" : "flow"
}

function headFor(col, side) {
  if (R.chapterColSet.has(col)) return ""
  if (side === "l") return R.story.title
  const ch = chapterAtCol(col)
  if (ch) return ch.name || ch.label
  return side === "s" ? R.story.title : R.story.author
}

/** How far the book slides so a shut book sits centred (spreads only). */
const shiftFor = (state) => (!R.spread || !state ? "0px" : state === "front" ? `${-R.pw / 2}px` : `${R.pw / 2}px`)

function setClosed(state) {
  const book = $("book")
  book.dataset.closed = state
  book.style.translate = shiftFor(state)
}

/**
 * Turning onto or off a cover: the book slides to stay centred and the boards (the open book's
 * hard covers) fade in or out with the turn. Returned as extra animations for startFlip.
 */
function closedMotion(fromPage, toPage, timing) {
  const a = closedAt(fromPage)
  const b = closedAt(toPage)
  if (a === b) return []
  const book = $("book")
  book.dataset.closed = "" // the animations below own the boards until the turn ends
  const t = { duration: FLIP_MS, easing: TURN_EASE, fill: "both", ...timing }
  const fade = a ? [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }]
  const boards = [...book.querySelectorAll(R.spread ? ".board" : ".board-r")].map((el) => el.animate(fade, t))
  return [book.animate([{ translate: shiftFor(a) }, { translate: shiftFor(b) }], t), ...boards]
}

function render() {
  const { L, R: Rp } = R.pages
  R.going = null
  if (R.heading === R.page) R.heading = null
  unfoldLeaf() // drop the turn's cloned strips
  setClosed(closedAt(R.page))
  if (R.spread) {
    showPage(L, R.page, "l")
    showPage(Rp, R.page + 1, "r")
  } else {
    showPage(L, -1, "l")
    showPage(Rp, R.page, "s")
  }
  updateChrome()
  scheduleSave()
  voice.rendered()
  if (R.heading !== null) queueMicrotask(headOn)
}

function updateChrome() {
  const pct = Math.round(progressPct() * 100)
  const bar = $("rProg")
  bar.style.setProperty("--p", R.laidOut ? progressPct() : 0)
  bar.setAttribute("aria-valuenow", String(pct))
  $("rPage").textContent = `${pageLabel(R.page)} · ${pct}%`
  const inText = R.laidOut && R.page >= TEXT0 && R.page <= lastTextPage()
  const ch = inText ? chapterAtCol(R.page - TEXT0) : null
  $("rChapter").textContent = ch ? [ch.label, ch.name].filter(Boolean).join(" · ") : R.page < TEXT0 ? R.story.title : ""
  $("turnPrev").disabled = R.page <= firstPage()
  $("turnNext").disabled = R.page >= lastPage()
  markTocCurrent()
}

function pageLabel(page) {
  const shut = closedAt(page)
  if (shut) return shut === "front" ? "Cover" : "Back Cover"
  if (page < TEXT0) return R.spread || page === 3 ? "Title Page" : "Inside Cover"
  if (R.laidOut && page > lastTextPage()) return "The End"
  const col = page - TEXT0
  if (R.spread && col + 1 < R.cols) return `Pages ${col + 1}–${col + 2} of ${R.cols}`
  return `Page ${col + 1} of ${R.cols}`
}

function progressPct() {
  if (!R.laidOut) return 0
  if (R.page + (R.spread ? 1 : 0) >= lastTextPage()) return 1 // the last text page is showing
  if (R.page < TEXT0) return 0
  const col = Math.min(R.cols - 1, R.page - TEXT0 + (R.spread ? 1 : 0))
  const b = blockAtCol(col)
  return Math.min(1, (R.wordsBefore[b] + (R.book.blocks[b]?.words || 0)) / R.totalWords)
}

// ---------------------------------------------------------------------------
// Turning pages
// ---------------------------------------------------------------------------

const FLIP_MS = 820
// A page lifts gently, sweeps over and floats down onto the other side.
const TURN_EASE = "cubic-bezier(.45,.05,.25,1)"

export function turn(dir, { forVoice = false } = {}) {
  if (!R.open || !R.laidOut) return
  if (!forVoice) R.heading = null
  settleFlip()
  const target = norm(R.page + dir * (R.spread ? 2 : 1))
  if (target === R.page) {
    nudge(dir)
    return
  }
  if (prefersReducedMotion()) {
    R.page = target
    render()
    $("book").animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 220 })
    return
  }
  if (R.spread) flipSpread(dir, target)
  else flipSingle(dir, target)
  R.going = target
  voice.rendered()
  sfx.play(closedAt(R.page) || closedAt(target) ? "open" : "turn")
}

function nudge(dir) {
  if (prefersReducedMotion()) return
  $("book").animate([{ transform: "none" }, { transform: `translateX(${-dir * 10}px)` }, { transform: "none" }], { duration: 300, easing: "ease-out" })
}

function startFlip(keyframes, extras, done, options = {}) {
  const leaf = R.leaf
  leaf.classList.add("turning")
  const { manual, ...timing } = options
  // A dragged page follows the pointer, so its angle maps linearly to the animation time.
  const anim = leaf.animate(keyframes, { duration: FLIP_MS, easing: manual ? "linear" : TURN_EASE, ...timing })
  const flip = { anim, extras, done, manual: !!manual }
  if (manual) {
    anim.pause()
    extras.forEach((a) => a.pause())
  }
  R.flip = flip
  anim.onfinish = () => {
    if (R.flip !== flip) return
    R.flip = null
    extras.forEach((a) => a.cancel())
    done()
  }
}

/** Ends a running flip immediately (used before any other navigation). */
function settleFlip() {
  const flip = R.flip
  if (!flip) return
  R.flip = null
  flip.anim.cancel()
  flip.extras.forEach((a) => a.cancel())
  flip.done()
}

// A paper leaf bends as it turns: it is cut into strips along fold lines (the hinge strip holds the
// real faces, the outer strips hold clones) and each fold adds a little rotation, so the free edge
// lifts first and trails as the page settles. Covers are boards and turn flat. Shading follows each
// strip's angle, and the lifted page casts a soft shadow just past its edge onto the page below.
const FOLDS = [0, 0.5, 0.78, 1] // fold lines across the leaf, from the hinge to the free edge
const CURL = 22 // degrees per fold at the strongest

/** Clips a face to the strip lo..hi of the page (fractions from the page's left), 1px overlap. */
function clipStrip(el, lo, hi) {
  el.style.clipPath = lo <= 0 && hi >= 1 ? "" : `inset(0 calc(${(1 - hi) * 100}% - 1px) 0 calc(${lo * 100}% - 1px))`
}

/** Builds the leaf's strips for a turn hinged on the left or right edge; returns them hinge first. */
function foldLeaf(hingeRight, bend) {
  const { F, B } = R.pages
  unfoldLeaf()
  const at = (i) => (hingeRight ? 1 - FOLDS[i] : FOLDS[i]) // fold i, from the page's left edge
  const strips = []
  let parent = R.leaf
  const count = bend ? FOLDS.length - 1 : 1
  for (let k = 0; k < count; k++) {
    let front = F.el
    let back = B.el
    if (k > 0) {
      const joint = document.createElement("div")
      joint.className = "joint"
      joint.style.transformOrigin = `${at(k) * 100}% 50%`
      front = F.el.cloneNode(true)
      back = B.el.cloneNode(true)
      joint.append(front, back)
      parent.append(joint)
      parent = joint
      strips[k - 1].joint = joint
    }
    const lo = bend ? Math.min(at(k), at(k + 1)) : 0
    const hi = bend ? Math.max(at(k), at(k + 1)) : 1
    clipStrip(front, lo, hi)
    clipStrip(back, 1 - hi, 1 - lo) // the back face is mirrored
    strips.push({ front, back, len: bend ? FOLDS[k + 1] - FOLDS[k] : 1, joint: null })
  }
  return strips
}

function unfoldLeaf() {
  if (!R.leaf) return
  R.leaf.querySelector(":scope > .joint")?.remove()
  R.pages.F.el.style.clipPath = ""
  R.pages.B.el.style.clipPath = ""
}

/**
 * Animations for one turn. The leaf goes from angle `from` to `to` (0 = lying on the `near` page,
 * 180 = lying on the `far` page). `near`/`far` are the pages under it, with `nearRight` telling
 * which side of the spine the near page is on. `fade` fades the leaf out as it passes 150°
 * (a single page turns over onto nothing).
 */
function turnAnimations({ hingeRight, from, to, bend, near, far, fade, timing, manual }) {
  const strips = foldLeaf(hingeRight, bend)
  const sgn = hingeRight ? 1 : -1
  const way = Math.sign(to - from)
  const N = 24
  const leafK = []
  const jointK = strips.map(() => [])
  const shadeK = strips.map(() => ({ f: [], b: [], fo: [], bo: [] }))
  const castK = { near: [], far: [] }
  for (let i = 0; i <= N; i++) {
    const s = i / N
    const base = from + (to - from) * s
    // The free edge leads while the page lifts and trails as it falls (manual drags keep leading).
    const shape = manual ? Math.sin(Math.PI * s) * 0.8 : Math.sin(Math.PI * s) * (0.3 + 0.9 * Math.cos(Math.PI * s))
    const lead = CURL * shape * way
    let angle = base
    let edge = 0
    let lift = 0
    strips.forEach((st, k) => {
      const prev = angle
      angle = k === 0 ? base : Math.min(180, Math.max(0, angle + lead))
      if (k > 0) jointK[k - 1].push({ offset: s, transform: `rotateY(${(sgn * (angle - prev)).toFixed(2)}deg)` })
      const rad = (angle * Math.PI) / 180
      edge += st.len * Math.cos(rad)
      lift += st.len * Math.sin(rad)
      // Light from the reader: a face darkens as it turns away.
      const c = Math.cos(rad / 2) ** 2
      shadeK[k].f.push({ offset: s, opacity: (0.6 * (1 - c)).toFixed(3) })
      shadeK[k].b.push({ offset: s, opacity: (0.6 * c).toFixed(3) })
      if (fade) {
        const o = Math.min(1, Math.max(0, 1 - (angle - 150) / 30)).toFixed(3)
        shadeK[k].fo.push({ offset: s, opacity: o })
        shadeK[k].bo.push({ offset: s, opacity: o })
      }
    })
    leafK.push({ offset: s, transform: `rotateY(${(sgn * base).toFixed(2)}deg) translateZ(${(2 * Math.sin(Math.PI * s)).toFixed(2)}px)` })
    // Cast shadow: short and dark while the page is low, wide and soft as it rises.
    const width = 0.05 + 0.5 * Math.min(1, lift)
    const dark = 0.6 - 0.32 * Math.min(1, lift)
    const cast = (on, x) => ({
      offset: s,
      transform: `translateX(${(x > 0 ? x * 100 : 0).toFixed(2)}%) scaleX(${width.toFixed(3)})`,
      opacity: (dark * (x > 0 ? 1 : Math.max(0, 1 + x / 0.25))).toFixed(3),
    })
    castK.near.push(cast("near", edge))
    castK.far.push(cast("far", -edge))
  }
  const t = { duration: FLIP_MS, fill: "both", ...timing }
  const extras = []
  strips.forEach((st, k) => {
    if (st.joint) extras.push(st.joint.animate(jointK[k], t))
    extras.push(st.front.querySelector(".pg-shade").animate(shadeK[k].f, t))
    extras.push(st.back.querySelector(".pg-shade").animate(shadeK[k].b, t))
    if (fade) extras.push(st.front.animate(shadeK[k].fo, t), st.back.animate(shadeK[k].bo, t))
  })
  const castOn = (page, onRight, frames) => {
    if (!page) return
    const el = page.cast
    el.classList.toggle("from-right", !onRight) // spine on the page's right: the shadow runs left
    extras.push(el.animate(onRight ? frames : frames.map((f) => ({ ...f, transform: f.transform.replace(/translateX\(/, "translateX(-") })), t))
  }
  castOn(near, hingeRight ? false : true, castK.near)
  castOn(far, hingeRight ? true : false, castK.far)
  return { keyframes: leafK, extras }
}

/** Timing for a turn: `manual` (dragged), and optional delay/duration (the opening). */
function turnTiming({ manual = false, delay, duration } = {}) {
  const t = {}
  if (delay) t.delay = delay
  if (duration) t.duration = duration
  return { manual, t }
}

function flipSpread(dir, target, opts) {
  const { L, R: Rp, F, B } = R.pages
  const leaf = R.leaf
  const { manual, t } = turnTiming(opts)
  const from = R.page
  const bend = !closedAt(from) && !closedAt(target) // boards turn flat
  const ease = manual ? { ...t, easing: "linear" } : { easing: TURN_EASE, ...t }
  let turnAnim
  if (dir > 0) {
    leaf.style.left = "var(--pw)"
    leaf.style.transformOrigin = "left center"
    showPage(F, R.page + 1, "r")
    showPage(B, R.page + 2, "l")
    showPage(Rp, R.page + 3, "r")
    turnAnim = turnAnimations({ hingeRight: false, from: 0, to: 180, bend, near: Rp, far: L, timing: ease, manual })
  } else {
    leaf.style.left = "0px"
    leaf.style.transformOrigin = "right center"
    showPage(F, R.page, "l")
    showPage(B, R.page - 1, "r")
    showPage(L, R.page - 2, "l")
    turnAnim = turnAnimations({ hingeRight: true, from: 0, to: 180, bend, near: L, far: Rp, timing: ease, manual })
  }
  const { keyframes, extras } = turnAnim
  extras.push(...closedMotion(from, target, manual ? { ...t, easing: "linear" } : t))
  startFlip(
    keyframes,
    extras,
    () => {
      R.page = target
      leaf.classList.remove("turning")
      render()
    },
    { manual, ...t },
  )
}

function flipSingle(dir, target, opts) {
  const { R: Rp, F, B } = R.pages
  const leaf = R.leaf
  const { manual, t } = turnTiming(opts)
  const from = R.page
  const bend = !closedAt(from) && !closedAt(target)
  const ease = manual ? { ...t, easing: "linear" } : { easing: TURN_EASE, ...t }
  leaf.style.left = "0px"
  leaf.style.transformOrigin = "left center"
  showPage(B, "blank", "s")
  if (dir > 0) {
    showPage(F, R.page, "s")
    showPage(Rp, target, "s")
  } else showPage(F, target, "s")
  const { keyframes, extras } = turnAnimations({
    hingeRight: false,
    from: dir > 0 ? 0 : 180,
    to: dir > 0 ? 180 : 0,
    bend,
    near: Rp,
    far: null,
    fade: true,
    timing: ease,
    manual,
  })
  extras.push(...closedMotion(from, target, manual ? { ...t, easing: "linear" } : t))
  startFlip(
    keyframes,
    extras,
    () => {
      R.page = target
      leaf.classList.remove("turning")
      render()
    },
    { manual, ...t },
  )
}

// ---------------------------------------------------------------------------
// Dragging a page
// ---------------------------------------------------------------------------
//
// Press on a page and pull it sideways: the leaf follows the pointer (the point you grabbed stays
// under it). Let go past halfway, or flick, and the page turns; otherwise it falls back.

let drag = null
let suppressClick = false

export function onDragStart(e) {
  if (!R.open || !R.laidOut || e.button !== 0 || !e.isPrimary) return
  settleFlip()
  drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dir: 0, flip: null, p: 0, vx: 0, lx: e.clientX, lt: e.timeStamp }
  // Capture now, so the release always comes back here even if it happens off the book.
  $("book").setPointerCapture?.(e.pointerId)
}

export function onDragMove(e) {
  if (!drag || e.pointerId !== drag.id) return
  if (!(e.buttons & 1)) return onDragEnd(e) // the release was missed
  const dx = e.clientX - drag.x0
  if (!drag.dir) {
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y0)) return
    const dir = dx < 0 ? 1 : -1
    const box0 = $("book").getBoundingClientRect()
    // In a spread, a page turns from its own side: pull the right page left, or the left page right.
    if (R.spread && (dir > 0) !== (drag.x0 > box0.left + box0.width / 2)) {
      endDrag()
      return
    }
    const target = norm(R.page + dir * (R.spread ? 2 : 1))
    if (target === R.page || prefersReducedMotion()) {
      drag = null
      if (target === R.page) nudge(dir)
      return
    }
    const book = $("book")
    const box = book.getBoundingClientRect()
    book.classList.add("dragging")
    // Hinge: the spine for spreads, the page's left edge for a single page. Turning onto or off a
    // cover slides the book, so use where the spine ends up.
    const slide = parseFloat(shiftFor(closedAt(target))) - parseFloat(shiftFor(closedAt(R.page)))
    const hinge = R.spread ? box.left + box.width / 2 + slide : box.left
    const reach = Math.max(R.pw * 0.6, Math.abs(drag.x0 - hinge))
    Object.assign(drag, { dir, target, hinge, reach })
    R.heading = null // the hand decides now
    if (R.spread) flipSpread(dir, target, { manual: true })
    else flipSingle(dir, target, { manual: true })
    drag.flip = R.flip
  }
  if (R.flip !== drag.flip) return endDrag()
  const dt = Math.max(1, e.timeStamp - drag.lt)
  drag.vx = 0.7 * ((e.clientX - drag.lx) / dt) + 0.3 * drag.vx
  drag.lx = e.clientX
  drag.lt = e.timeStamp
  drag.p = dragProgress(e.clientX)
  const t = drag.p * FLIP_MS
  drag.flip.anim.currentTime = t
  drag.flip.extras.forEach((a) => (a.currentTime = t))
}

/** How far the leaf has turned (0..1) with the pointer at x. */
function dragProgress(x) {
  const { dir, hinge, reach } = drag
  if (!R.spread && dir < 0) return Math.min(1, Math.max(0, (x - drag.x0) / (R.pw * 0.9))) // the page comes back in
  const along = dir > 0 ? x - hinge : hinge - x
  return Math.acos(Math.min(1, Math.max(-1, along / reach))) / Math.PI
}

export function onDragEnd(e) {
  if (!drag || (e && e.pointerId !== drag.id)) return
  const d = drag
  endDrag()
  if (!d.dir) return
  suppressClick = true
  setTimeout(() => (suppressClick = false), 0)
  const flip = d.flip
  if (R.flip !== flip) return
  // A flick in the turning direction completes the turn even if it is not halfway yet.
  const flick = -d.dir * d.vx > 0.45
  const complete = d.p > 0.5 || (flick && d.p > 0.04)
  const rate = 1.7
  const all = [flip.anim, ...flip.extras]
  // At either end the animation is already there: play() would rewind and replay the whole turn.
  const run = (a) => (complete ? d.p >= 0.999 : d.p <= 0.001) ? a.finish() : a.play()
  if (complete) {
    sfx.play(closedAt(R.page) || closedAt(d.target) ? "open" : "turn")
    all.forEach((a) => {
      a.playbackRate = rate
      run(a)
    })
    return
  }
  // Fall back: run the turn backwards, then show the current pages again.
  const restore = () => {
    R.leaf.classList.remove("turning")
    render()
  }
  flip.done = restore
  flip.anim.onfinish = () => {
    if (R.flip !== flip) return
    R.flip = null
    flip.extras.forEach((a) => a.cancel())
    flip.anim.cancel()
    restore()
  }
  all.forEach((a) => {
    a.playbackRate = -rate
    run(a)
  })
}

function endDrag() {
  if (!drag) return
  const book = $("book")
  book.classList.remove("dragging")
  if (book.hasPointerCapture?.(drag.id)) book.releasePointerCapture(drag.id)
  drag = null
  setTimeout(headOn, 0) // a press that turned nothing held up the voice's page turn; any click goes first
}

/** Pointer capture lost (window blur, the book removed): drop the drag, falling back if a turn was started. */
export function onDragCancel(e) {
  if (!drag || (e && e.pointerId !== drag.id)) return
  if (!drag.dir) return endDrag()
  drag.p = Math.min(drag.p, 0.5)
  drag.vx = 0
  onDragEnd()
}

/** The shut book rises into view on its cover and stays shut until the reader turns it. */
function openingAnimation() {
  const bookEl = $("book")
  R.page = firstPage()
  render()
  bookEl.animate([{ transform: "translateY(40px) rotateX(14deg)", opacity: 0 }, { transform: "none", opacity: 1 }], {
    duration: 620,
    easing: "cubic-bezier(.3,.1,.25,1)",
  })
}

export function goToPage(page) {
  R.heading = null
  settleFlip()
  R.page = norm(page)
  render()
}

// ---------------------------------------------------------------------------
// For the voice (listen.js)
// ---------------------------------------------------------------------------

/** The page (left page of a spread) being shown, or turned to. */
export const facing = () => R.heading ?? R.going ?? R.page

/** The block at the top of that page, or -1 on the covers. */
export function topBlock() {
  const page = facing()
  return page < TEXT0 || page > lastTextPage() ? -1 : blockAtCol(page - TEXT0)
}

/**
 * Where a passage of block `b` is printed (start..end as in speech.js): its `page`, and if it runs
 * over onto pages you have to turn to, the page it goes on to (`then`) and how much of it comes first.
 */
export function spotOf(b, start, end) {
  const el = $("measure").children[b]
  const left = $("measure").getBoundingClientRect().left
  const widths = new Map() // page → width of the passage's lines on it
  for (const r of (el && rangeIn(el, start, end)?.getClientRects()) || []) {
    const page = norm(Math.max(0, Math.floor((r.left - left + 2) / R.stride)) + TEXT0)
    widths.set(page, (widths.get(page) || 0) + r.width)
  }
  const [first, second] = [...widths].sort((x, y) => x[0] - y[0])
  if (!first) return { page: pageForBlock(b) }
  return second ? { page: first[0], then: second[0], share: first[1] / (first[1] + second[1]) } : { page: first[0] }
}

/** Shows a page for the voice: turns to it when it is close, else jumps. */
export function showPageOf(page) {
  if (drag || facing() === page) return
  const steps = Math.abs(page - R.page) / (R.spread ? 2 : 1)
  if (document.hidden || steps > (R.page < TEXT0 ? 3 : 1)) return goToPage(page)
  settleFlip()
  R.heading = page
  headOn()
}

function headOn() {
  if (R.heading === null || R.flip || drag || !R.open) return
  if (R.heading === R.page) R.heading = null
  else turn(Math.sign(R.heading - R.page), { forVoice: true })
}

// ---------------------------------------------------------------------------
// Relayout (resize, text size)
// ---------------------------------------------------------------------------

function relayout() {
  if (!R.open || !R.laidOut) return
  const at = anchor()
  const shut = closedAt(R.page) // a shut book stays shut
  settleFlip()
  layout()
  measure()
  R.page = shut === "front" ? norm(1) : shut === "back" ? lastPage() : pageForBlock(at.block, at.frac)
  R.heading = null
  R.page = voice.relaid() ?? R.page
  render()
  buildToc()
}

export function changeFont(delta) {
  const next = Math.max(FONT_MIN, Math.min(FONT_MAX, settings.fontSize + delta))
  if (next === settings.fontSize) return
  save({ fontSize: next })
  fontsReady().then(relayout)
}

let resizeTimer = 0
export function onResize() {
  if (!R.open) return
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    const s = $("stage").getBoundingClientRect()
    if (`${s.width}x${s.height}` !== R.size) relayout()
  }, 140)
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

let saveTimer = 0
let pendingSave = null

function scheduleSave(delay = 500) {
  // Nothing is known about the place until the text is measured (the opening shows the cover first).
  if (!R.story || !R.laidOut) return
  clearTimeout(saveTimer)
  const id = R.story.id
  pendingSave = { id, record: { ...anchor(), pct: progressPct(), lastRead: Date.now(), finished: progressPct() >= 1 } }
  saveTimer = setTimeout(flushSave, delay)
}

addEventListener("pagehide", () => flushSave())

function flushSave() {
  clearTimeout(saveTimer)
  if (!pendingSave) return
  const { id, record } = pendingSave
  pendingSave = null
  saveProgress(id, record)
}

// ---------------------------------------------------------------------------
// Contents
// ---------------------------------------------------------------------------

function buildToc() {
  const list = $("tocList")
  const items = [{ label: "", name: "Title Page", page: 3 }]
  R.book.chapters.forEach((c, i) => items.push({ label: c.label, name: c.name || c.label, page: R.chapterCols[i] + TEXT0, chapter: true }))
  list.replaceChildren(
    ...items.map((it) => {
      const li = document.createElement("li")
      const b = h(
        `<button data-page="${it.page}"><span class="t-label">${escapeHtml(it.chapter && it.name !== it.label ? it.label : "")}</span>` +
          `<span class="t-name">${escapeHtml(it.name)}</span><span class="t-page">${it.page >= TEXT0 ? it.page - TEXT0 + 1 : ""}</span></button>`,
      )
      b.addEventListener("click", () => {
        goToPage(it.page)
        $("toc").hidden = true
      })
      li.append(b)
      return li
    }),
  )
  $("rToc").hidden = R.book.chapters.length === 0
  // Chapter starts as ticks on the progress line (by share of words, like the progress itself).
  $("rTicks").replaceChildren(
    ...R.book.chapters.slice(1).map((c) => {
      const tick = document.createElement("b")
      tick.style.left = `${((R.wordsBefore[c.block] || 0) / R.totalWords) * 100}%`
      return tick
    }),
  )
  markTocCurrent()
}

function markTocCurrent() {
  const buttons = [...$("tocList").querySelectorAll("button")]
  let current = null
  for (const b of buttons) if (norm(Number(b.dataset.page)) <= R.page) current = b
  buttons.forEach((b) => b.classList.toggle("current", b === current))
}

export function toggleToc(force) {
  const toc = $("toc")
  if (force !== false && !R.book?.chapters.length) return // nothing to list
  toc.hidden = force === undefined ? !toc.hidden : !force
  if (!toc.hidden) toc.querySelector("button.current")?.focus()
}

// ---------------------------------------------------------------------------
// Chrome: theme, bars, input
// ---------------------------------------------------------------------------

export function togglePageTheme() {
  save({ pageTheme: settings.pageTheme === "dark" ? "light" : "dark" })
  $("reader").dataset.page = settings.pageTheme
  updateThemeButton()
}

function updateThemeButton() {
  $("rPageTheme").innerHTML = icon(settings.pageTheme === "dark" ? "sun" : "moon")
  $("rPageTheme").title = settings.pageTheme === "dark" ? "Light Pages (T)" : "Dark Pages (T)"
}

let idleTimer = 0
export function wakeBars() {
  const reader = $("reader")
  reader.classList.remove("idle")
  clearTimeout(idleTimer)
  idleTimer = setTimeout(() => {
    if (!$("toc").hidden || !$("ambPanel").hidden || !$("voicePanel").hidden || $("lStatus").textContent || reader.querySelector(".rbar:hover, .rfoot:hover")) return wakeBars()
    reader.classList.add("idle")
  }, 2800)
}

export function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  else document.documentElement.requestFullscreen().catch(() => {})
}

let wheelAcc = 0
let wheelLock = 0
let wheelReset = 0
export function onWheel(e) {
  if (!R.open) return
  e.preventDefault()
  wheelAcc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX
  clearTimeout(wheelReset)
  wheelReset = setTimeout(() => (wheelAcc = 0), 220)
  const now = performance.now()
  if (Math.abs(wheelAcc) >= 40 && now > wheelLock) {
    turn(wheelAcc > 0 ? 1 : -1)
    wheelAcc = 0
    wheelLock = now + 420
  }
}

export function onBookClick(e) {
  if (!R.open || suppressClick || String(getSelection()).trim()) return
  if (voice.clicked(e)) return
  const r = $("book").getBoundingClientRect()
  const x = e.clientX - r.left
  if (R.spread) turn(x < r.width / 2 ? -1 : 1)
  else turn(x < r.width * 0.3 ? -1 : 1)
}

export function readerKey(e) {
  if (e.target.closest?.("input, select, textarea")) {
    if (e.key === "Escape") e.target.blur()
    return
  }
  const k = e.key
  if (k === "Escape") {
    if (!$("toc").hidden) toggleToc(false)
    else if (!$("ambPanel").hidden) ambience.togglePanel(false)
    else if (!$("voicePanel").hidden) closeVoicePanel()
    else closeReader()
  } else if (k === "ArrowRight" || k === "PageDown" || (k === " " && !e.shiftKey)) turn(1)
  else if (k === "ArrowLeft" || k === "PageUp" || (k === " " && e.shiftKey)) turn(-1)
  else if (k === "Home") goToPage(0)
  else if (k === "End") goToPage(lastPage())
  else if (k === "t" || k === "T") togglePageTheme()
  else if (k === "+" || k === "=") changeFont(1)
  else if (k === "-" || k === "_") changeFont(-1)
  else if (k === "c" || k === "C") toggleToc()
  else if (k === "f" || k === "F") toggleFullscreen()
  else if (k === "m" || k === "M") ambience.toggleMute()
  else if (k === "a" || k === "A") ambience.togglePanel()
  else if (!voice.key(k)) return
  e.preventDefault()
  wakeBars()
}
