import { fontUrl, MOODS, nearest, pairUrl } from "./moods.js"
import { contrast, pageAt, palette, toHex, toRgb } from "./palette.js"
import { SAMPLES } from "./sample.js"

const $ = (id) => document.getElementById(id)
const clamp = (v) => Math.min(1, Math.max(0, v))
const ROLES = [["page", "Page"], ["panel", "Panel"], ["ink", "Text"], ["main", "Main"], ["second", "Second"]]

/**
 * The whole look. `mood` and `pair` pick the fonts, the rest picks the colours.
 * The pin has its own place, since it still moves while the colours are kept.
 */
let look = { pin: [0.12, 0.6], x: 0.12, y: 0.6, turn: 0, isFlipped: false, mood: 0, pair: 0 }
let sample = "website"
const past = []
const words = {}

// ---------- Drawing ----------
const loaded = new Set()
function load(url) {
  if (loaded.has(url)) return
  loaded.add(url)
  document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: url }))
}

const fontsOf = ({ mood, pair }) => MOODS[mood].fonts[pair]
/** Quoted, with a stand-in for while the font loads */
const stack = (family) => `"${family}", system-ui, sans-serif`

function wear(element, { x, y, turn, isFlipped, ...type }) {
  const colors = palette({ x, y, turn, isFlipped })
  const [head, weight, text] = fontsOf(type)
  load(pairUrl(fontsOf(type)))
  for (const [role, color] of Object.entries(colors)) if (role !== "isDark") element.style.setProperty(`--${role}`, toHex(color))
  // For pictures: something bright and something deep, whichever way round the page is
  element.style.setProperty("--bright", toHex(colors.isDark ? colors.ink : colors.panel))
  element.style.setProperty("--deep", toHex(colors.isDark ? colors.panel : colors.ink))
  element.style.setProperty("--head", stack(head))
  element.style.setProperty("--head-weight", weight)
  element.style.setProperty("--text", stack(text))
  return colors
}

function drawMap() {
  const canvas = $("map").querySelector("canvas")
  const pen = canvas.getContext("2d")
  const size = canvas.width
  const picture = pen.createImageData(size, size)
  for (let row = 0; row < size; row++)
    for (let col = 0; col < size; col++) picture.data.set([...toRgb(pageAt(col / (size - 1), 1 - row / (size - 1))), 255], (row * size + col) * 4)
  pen.putImageData(picture, 0, 0)
}

let addressWait
function draw() {
  const colors = wear($("sample"), look)
  fit()
  const pin = $("pin")
  pin.style.left = `${look.pin[0] * 100}%`
  pin.style.top = `${(1 - look.pin[1]) * 100}%`
  pin.style.setProperty("--fill", toHex(colors.main))
  const near = nearest(...look.pin)
  $("moods").querySelectorAll("button").forEach((button, i) => button.setAttribute("aria-pressed", String(MOODS[i] === near)))

  $("pairs").innerHTML = MOODS[look.mood].fonts
    .map(([head, weight, text], i) => `<button type="button" data-pair="${i}" aria-pressed="${i === look.pair}" title="${head} with ${text}"><b style='font-family: ${stack(head)}; font-weight: ${weight}'>Aa</b><span style='font-family: ${stack(head)}; font-weight: ${weight}'>${head}</span><span style='font-family: ${stack(text)}'>${text === head ? "For Everything" : text}</span></button>`)
    .join("")
  MOODS[look.mood].fonts.forEach((pair) => load(pairUrl(pair)))

  $("swatches").innerHTML = ROLES.map(([role, name]) => {
    const hex = toHex(colors[role])
    const isDark = contrast(colors[role], [1, 0, 0]) > 4.5
    const ratio = role === "ink" || role === "main" ? contrast(colors[role], colors.page) : 0
    return `<button type="button" data-hex="${hex}" title="Copy ${hex}" style="--fill: ${hex}; color: ${isDark ? "#fff" : "#17191d"}"><b>${name}</b><span>${hex}</span>${ratio ? `<small>${ratio.toFixed(1)} : 1</small>` : ""}</button>`
  }).join("")
  $("turn").value = look.turn
  $("flip").setAttribute("aria-pressed", String(look.isFlipped))
  $("undo").disabled = past.length === 0
  // Browsers limit how often the address may change, so wait for the end of a drag
  clearTimeout(addressWait)
  addressWait = setTimeout(() => history.replaceState(null, "", `#${write(look)}~${sample}`), 150)
}

function drawSample() {
  $("sample").innerHTML = SAMPLES[sample].html()
  $("tabs").querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.sample === sample)))
  $("words").value = words[sample] ?? SAMPLES[sample].words
  drawWords()
}
function drawWords() {
  $("sample").querySelector("[data-words]").textContent = $("words").value.trim() || SAMPLES[sample].words
  fit()
}

/** Shrinks a long headline until everything around it still has its place */
function fit() {
  const sheet = $("sample")
  const headline = sheet.querySelector("[data-words]")
  const column = headline.parentElement
  const room = column.closest(".site__hero, .poster__text") ?? sheet
  const isFitting = (size) => {
    sheet.style.setProperty("--fit", size)
    const box = room.getBoundingClientRect()
    const side = column.getBoundingClientRect()
    // The poster's words carry a little padding of their own, which may stick out
    const right = side.right - parseFloat(getComputedStyle(column).paddingRight) + parseFloat(getComputedStyle(headline).fontSize) * 0.2
    const last = column.lastElementChild.getBoundingClientRect()
    return column.firstElementChild.getBoundingClientRect().top >= box.top - 1 && last.bottom <= box.bottom - 6 && [...headline.getClientRects()].every((line) => line.right <= right + 1) && headline.scrollWidth <= headline.clientWidth + 1
  }
  headline.classList.remove("is-broken")
  let [low, high] = [0.4, 1]
  if (isFitting(high)) return
  if (!isFitting(low)) headline.classList.add("is-broken")
  for (let i = 0; i < 6; i++) {
    const middle = (low + high) / 2
    if (isFitting(middle)) low = middle
    else high = middle
  }
  sheet.style.setProperty("--fit", low)
}

// ---------- Looks as short text, for links and saving ----------
const write = ({ x, y, turn, isFlipped, mood, pair }) => [Math.round(x * 1000), Math.round(y * 1000), turn, Number(isFlipped), mood, pair].join(".")
function read(text) {
  const n = String(text).split(".").map(Number)
  if (n.length !== 6 || n.some((v) => !Number.isFinite(v)) || !MOODS[n[4]]?.fonts[n[5]]) return null
  const at = [clamp(n[0] / 1000), clamp(n[1] / 1000)]
  return { pin: at, x: at[0], y: at[1], turn: Math.min(180, Math.max(-180, n[2])), isFlipped: n[3] === 1, mood: n[4], pair: n[5] }
}

// ---------- Changing the look ----------
let lastKind = ""
let lastAt = 0
/** Changes of one kind in quick succession, like dragging, are one undo step */
function change(next, kind) {
  const now = Date.now()
  if (kind !== lastKind || now - lastAt > 700) past.push(look)
  if (past.length > 60) past.shift()
  lastKind = kind
  lastAt = now
  look = { ...look, ...next }
  draw()
}

function moveTo(x, y, kind = "move") {
  const at = { x: clamp(x), y: clamp(y) }
  const near = MOODS.indexOf(nearest(at.x, at.y))
  const next = { pin: [at.x, at.y] }
  if (!$("lock-colour").checked) Object.assign(next, at)
  if (!$("lock-type").checked && near !== look.mood) Object.assign(next, { mood: near, pair: 0 })
  if ($("lock-type").checked && $("lock-colour").checked) return say("Fonts and colours are both kept. Untick one to change it.")
  change(next, kind)
}

function undo() {
  if (!past.length) return
  look = past.pop()
  lastKind = ""
  draw()
}

function surprise() {
  if ($("lock-type").checked && $("lock-colour").checked) return say("Fonts and colours are both kept. Untick one to change it.")
  const next = {}
  if (!$("lock-colour").checked) Object.assign(next, { x: Math.random(), y: Math.random(), turn: Math.random() < 0.4 ? Math.round(Math.random() * 180 - 90) * 2 : 0, isFlipped: Math.random() < 0.15 })
  if (!$("lock-type").checked) {
    const mood = $("lock-colour").checked ? Math.floor(Math.random() * MOODS.length) : MOODS.indexOf(nearest(next.x, next.y))
    Object.assign(next, { mood, pair: Math.floor(Math.random() * 3) })
  }
  if (!$("lock-colour").checked) next.pin = [next.x, next.y]
  else next.pin = [MOODS[next.mood].x, MOODS[next.mood].y]
  change(next, `surprise ${Date.now()}`)
}

// ---------- The map ----------
load(fontUrl(MOODS.map(({ fonts: [[head, weight]] }) => [head, [weight]])))
$("moods").innerHTML = MOODS.map(({ name, x, y, fonts: [[head, weight]], ink }, i) => `<button type="button" data-mood="${i}" aria-pressed="false" style='left: ${x * 100}%; top: ${(1 - y) * 100}%; color: ${toHex(ink)}; font-family: ${stack(head)}; font-weight: ${weight}'>${name}</button>`).join("")
$("tabs").innerHTML = Object.entries(SAMPLES).map(([key, { label }]) => `<button type="button" data-sample="${key}">${label}</button>`).join("")

const map = $("map")
const drop = (e) => {
  const box = map.getBoundingClientRect()
  moveTo((e.clientX - box.left) / box.width, 1 - (e.clientY - box.top) / box.height)
}
map.addEventListener("pointerdown", (e) => {
  if (e.button || e.target.closest("[data-mood]")) return
  map.setPointerCapture(e.pointerId)
  drop(e)
})
map.addEventListener("pointermove", (e) => map.hasPointerCapture(e.pointerId) && drop(e))
$("pin").addEventListener("keydown", (e) => {
  const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
  if (!by) return
  e.preventDefault()
  const far = e.shiftKey ? 0.1 : 0.025
  moveTo(look.pin[0] + by[0] * far, look.pin[1] + by[1] * far)
})

// ---------- Buttons ----------
document.addEventListener("click", (e) => {
  const button = e.target.closest("button")
  if (!button) return
  const { mood, pair, hex, sample: to } = button.dataset
  if (mood) moveTo(MOODS[mood].x, MOODS[mood].y, `mood ${mood}`)
  else if (pair) {
    change({ pair: Number(pair) }, `pair ${pair}`)
    $("pairs").querySelector(`[data-pair="${pair}"]`).focus({ preventScroll: true })
  } else if (hex) copy(hex, `Copied ${hex}`)
  else if (to) {
    sample = to
    drawSample()
    draw()
  }
})
$("undo").addEventListener("click", undo)
$("surprise").addEventListener("click", surprise)
$("flip").addEventListener("click", () => change({ isFlipped: !look.isFlipped }, `flip ${Date.now()}`))
$("turn").addEventListener("input", (e) => change({ turn: Number(e.target.value) }, "turn"))
$("words").addEventListener("input", (e) => {
  words[sample] = e.target.value
  drawWords()
})
addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() !== "z" || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.target.matches('[type="text"]')) return
  e.preventDefault()
  undo()
})

let toastWait
function say(text) {
  $("toast").textContent = text
  $("toast").classList.add("is-on")
  clearTimeout(toastWait)
  toastWait = setTimeout(() => $("toast").classList.remove("is-on"), 2400)
}
async function copy(text, done) {
  try {
    await navigator.clipboard.writeText(text)
    say(done)
  } catch {
    say("This browser blocked copying.")
  }
}

$("copy").addEventListener("click", () => {
  const colors = palette(look)
  const [head, weight, text] = fontsOf(look)
  const lines = Object.entries(colors).filter(([role]) => role !== "isDark").map(([role, color]) => `  --${role}: ${toHex(color)};`)
  copy(
    `/* ${MOODS[look.mood].name}, from the Type And Colour Studio */
@import url("${pairUrl(fontsOf(look))}");

:root {
${lines.join("\n")}
  --font-head: "${head}", sans-serif;
  --font-text: "${text}", sans-serif;
  color-scheme: ${colors.isDark ? "dark" : "light"};
}

body {
  background: var(--page);
  color: var(--ink);
  font-family: var(--font-text);
}

h1, h2, h3 {
  font-family: var(--font-head);
  font-weight: ${weight};
}
`,
    "Copied the colours and fonts as CSS",
  )
})

// ---------- Saved looks ----------
const KEY = "type-and-colour-looks"
function saved() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(list) ? list.filter(read) : []
  } catch {
    return []
  }
}
function keep(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
    drawSaved()
    return true
  } catch {
    say("This browser won't save here.")
    return false
  }
}
function drawSaved() {
  $("saved").innerHTML = saved().map((text) => `<li><button type="button" class="chip" data-look="${text}"><b>Aa</b><i></i><i></i></button><button type="button" class="chip__drop" data-drop="${text}" aria-label="Remove this look"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button></li>`).join("")
  $("saved").querySelectorAll(".chip").forEach((chip) => {
    const one = read(chip.dataset.look)
    wear(chip, one)
    chip.setAttribute("aria-label", `${MOODS[one.mood].name} with ${fontsOf(one)[0]}`)
    chip.title = chip.getAttribute("aria-label")
  })
}
$("save").addEventListener("click", () => {
  const text = write(look)
  if (saved().includes(text)) return say("This look is already saved.")
  if (keep([text, ...saved()].slice(0, 12))) say("Saved in this browser")
})
$("saved").addEventListener("click", (e) => {
  const { look: text, drop: gone } = e.target.closest("button")?.dataset ?? {}
  if (text) change(read(text), `saved ${Date.now()}`)
  if (gone) {
    keep(saved().filter((one) => one !== gone))
    $("save").focus({ preventScroll: true })
  }
})

// ---------- Start ----------
const fromAddress = () => {
  const [text, name] = location.hash.slice(1).split("~")
  if (Object.hasOwn(SAMPLES, name ?? "")) sample = name
  return read(text)
}
addEventListener("hashchange", () => {
  const next = fromAddress()
  if (!next) return
  drawSample()
  change(next, `link ${Date.now()}`)
})
look = fromAddress() ?? { ...look, pin: [MOODS[7].x, MOODS[7].y], x: MOODS[7].x, y: MOODS[7].y, mood: 7 }
drawMap()
drawSample()
draw()
drawSaved()
new ResizeObserver(fit).observe($("sample"))
// Fonts arrive late, and each has its own width
document.fonts.addEventListener("loadingdone", fit)
