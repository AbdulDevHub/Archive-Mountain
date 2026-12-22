// Effects Playground: one page that loads each effect's own folder in an iframe.
// effects.json is the list (also read by Gallery/tools/assemble-site.mjs to publish the folders).
// thumbs/<slug>.webp are small copies of each effect's Screenshot.png (tools/make-thumbs.py).
const REPO = "https://github.com/AbdulDevHub/Archive-Mountain/tree/main/"

const $ = (id) => document.getElementById(id)
const list = $("list")
const chips = $("chips")
const frame = $("frame")
const filter = $("filter")
const cover = $("cover")

const encodePath = (path) => path.split("/").map(encodeURIComponent).join("/")
/** Where the effect runs: its folder's index.html, or a built app's own URL */
const srcOf = (e) => e.src ?? `/${encodePath(e.folder)}/index.html`
const sourceOf = (e) => REPO + encodePath(e.folder ?? e.source)
const thumbOf = (e) => `thumbs/${e.slug}.webp`

let effects = []
let shown = [] // the effects that match the chosen kind and the search
let current = null
let kind = "All"
let coverTimer = 0

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])
}

function renderList() {
  const words = filter.value.toLowerCase().split(/\s+/).filter(Boolean)
  shown = effects.filter((e) => {
    const haystack = `${e.name} ${e.group} ${e.description} ${e.tags.join(" ")}`.toLowerCase()
    return (kind === "All" || e.group === kind) && words.every((w) => haystack.includes(w))
  })
  list.innerHTML = shown.length
    ? shown.map((e) => `<button type="button" data-slug="${e.slug}"><img src="${thumbOf(e)}" alt="" width="132" height="78" loading="lazy" /><span>${escapeHtml(e.name)}</span></button>`).join("")
    : `<p class="empty">No effects match your search. Try another word or choose All.</p>`
  for (const chip of chips.children) chip.setAttribute("aria-pressed", String(chip.dataset.kind === kind))
  markCurrent()
}

function markCurrent() {
  for (const item of list.querySelectorAll("button")) {
    if (item.dataset.slug === current?.slug) {
      item.setAttribute("aria-current", "true")
      // Centre it in the strip only; scrollIntoView could also move the page
      list.scrollLeft = item.offsetLeft - list.offsetLeft - (list.clientWidth - item.offsetWidth) / 2
    } else item.removeAttribute("aria-current")
  }
  const place = shown.indexOf(current)
  $("place").textContent = place === -1 ? `${shown.length} found` : `${place + 1} of ${shown.length}`
  $("prev").disabled = $("next").disabled = shown.length === 0
}

/** Loads the effect behind its picture. `replace` keeps effects out of the browser's Back history */
function load(e) {
  cover.src = thumbOf(e)
  cover.classList.remove("is-gone")
  clearTimeout(coverTimer)
  coverTimer = setTimeout(() => cover.classList.add("is-gone"), 4000) // never hide a slow effect for long
  frame.contentWindow.location.replace(srcOf(e))
}

function show(e, { updateHash = true } = {}) {
  current = e
  $("name").textContent = e.name
  $("desc").textContent = e.description
  $("open").href = srcOf(e)
  $("source").href = sourceOf(e)
  document.title = `${e.name} · Effects Playground`
  frame.title = `${e.name} preview`
  load(e)
  markCurrent()
  if (updateHash) history.replaceState(null, "", `#${e.slug}`)
}

function step(delta) {
  if (!shown.length) return
  const at = shown.indexOf(current)
  show(at === -1 ? shown[0] : shown[(at + delta + shown.length) % shown.length])
}

function fromHash() {
  const slug = decodeURIComponent(location.hash.slice(1))
  const found = effects.find((e) => e.slug === slug)
  show(found ?? effects[0], { updateHash: Boolean(found) })
}

async function init() {
  effects = await (await fetch("effects.json")).json()
  chips.innerHTML = ["All", ...new Set(effects.map((e) => e.group))]
    .map((k) => `<button type="button" data-kind="${escapeHtml(k)}">${escapeHtml(k)}</button>`)
    .join("")
  frame.addEventListener("load", () => {
    if (frame.contentWindow.location.href === "about:blank") return
    clearTimeout(coverTimer)
    cover.classList.add("is-gone")
  })
  renderList()
  fromHash()

  chips.addEventListener("click", (event) => {
    const chip = event.target.closest("button")
    if (!chip) return
    kind = chip.dataset.kind
    renderList()
  })
  list.addEventListener("click", (event) => {
    const item = event.target.closest("button")
    if (item) show(effects.find((e) => e.slug === item.dataset.slug))
  })
  // A normal mouse wheel moves the strip sideways
  list.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || list.scrollWidth <= list.clientWidth) return
    event.preventDefault()
    list.scrollLeft += event.deltaY
  }, { passive: false })
  filter.addEventListener("input", renderList)
  $("prev").addEventListener("click", () => step(-1))
  $("next").addEventListener("click", () => step(1))
  $("reload").addEventListener("click", () => load(current))
  window.addEventListener("hashchange", fromHash)
  document.addEventListener("keydown", (event) => {
    if (event.target === filter || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === "ArrowRight") step(1)
    else if (event.key === "ArrowLeft") step(-1)
    else return
    event.preventDefault()
  })
}

init().catch((err) => {
  $("name").textContent = "Could Not Load The Effects"
  $("desc").textContent = `Reload the page to try again. (${err.message})`
})
