import { clean, compare, detect, group, lookAlikes, parse, SEPARATORS } from "./dupes.js"

const $ = (id) => document.getElementById(id)
const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const many = (n, one, more = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : more}`

const COLOURS = 8
/** Past this, lighting up every repeat would slow the typing down */
const MOST_LIT = 4000
/** Rows drawn at once; Copy and Download always take everything */
const MOST_ROWS = 500

const SAMPLE = {
  one: "Oranges\nMilk\nBread\noranges\nCoffee\nTomatoes\nmilk\nOlive oil\nTomatos\nBread\nEggs\nOranges!\nHoney\nCofee",
  two: ["Amina\nBen\nChloe\nDavid\nElif\nFarah", "ben\nChloé\nElif\nGeorge\nHana"],
}

const state = { mode: "one", tab: "repeats", keep: "first", sort: "none", same: new Map(), join: "same" }
let found = null

const box = (id) => {
  const text = $(id)
  return { text, glow: text.previousElementSibling }
}
const boxes = { a: box("a"), b: box("b") }

$("separator").innerHTML =
  `<option value="auto">Auto</option>` + Object.entries(SEPARATORS).map(([key, { name }]) => `<option value="${key}">${name}</option>`).join("") + `<option value="custom">Your Own</option>`

// ---------- Working it out ----------

function separatorFor(text) {
  const chosen = $("separator").value
  if (chosen === "auto") return detect(text)
  if (chosen === "custom") return $("custom").value || detect(text)
  return chosen
}

let alikeWait
function findAlike() {
  if (state.mode !== "one") return
  found.alike = lookAlikes(found.a.groups)
  draw()
}

function hunt() {
  const options = Object.fromEntries(["capitals", "accents", "punctuation"].map((id) => [id, $(id).checked]))
  const read = (id) => {
    const text = boxes[id].text.value
    const separator = separatorFor(text)
    const items = parse(text, separator)
    return { separator, items, groups: group(items, options, state.same) }
  }
  const a = read("a")
  $("separator").options[0].textContent = a.items.length ? `Auto (${SEPARATORS[detect(boxes.a.text.value)].name})` : "Auto"

  if (state.mode === "one") {
    const repeats = a.groups.filter((g) => g.items.length > 1)
    found = { a, repeats, alike: undefined }
    // Comparing every pair takes longer, so it waits for a pause in the typing
    clearTimeout(alikeWait)
    alikeWait = setTimeout(findAlike, a.groups.length > 200 ? 350 : 0)
    light("a", repeats)
  } else {
    const b = read("b")
    found = { a, b, ...compare(a.groups, b.groups) }
    const shared = new Set(b.groups.map((g) => g.key))
    const both = a.groups.filter((g) => shared.has(g.key))
    const order = new Map(both.map((g, i) => [g.key, i]))
    light("a", both)
    light("b", b.groups.filter((g) => order.has(g.key)).sort((x, y) => order.get(x.key) - order.get(y.key)))
  }
  draw()
}

/** Paints each group behind the words in the text box, one colour per group */
function light(id, groups) {
  const { text, glow } = boxes[id]
  const marks = groups.flatMap((g, i) => g.items.map((item) => ({ ...item, colour: i % COLOURS }))).sort((x, y) => x.start - y.start)
  let html = ""
  let at = 0
  if (marks.length <= MOST_LIT) {
    for (const { start, end, colour } of marks) {
      html += `${escape(text.value.slice(at, start))}<mark class="c${colour}">${escape(text.value.slice(start, end))}</mark>`
      at = end
    }
    html += escape(text.value.slice(at))
  }
  glow.innerHTML = `${html}\n`
  followScroll(id)
}

function followScroll(id) {
  const { text, glow } = boxes[id]
  // The text box loses the width of its scrollbar, so its backing has to as well
  glow.style.width = `${text.clientWidth}px`
  glow.style.transform = `translateY(${-text.scrollTop}px)`
}

// ---------- Showing it ----------

function tabsFor() {
  if (state.mode === "two")
    return [
      ["both", "In Both", found.both.length],
      ["onlyA", "Only In First", found.onlyA.length],
      ["onlyB", "Only In Second", found.onlyB.length],
    ]
  return [
    ["repeats", "Repeats", found.repeats.length],
    ["clean", "Clean List", cleaned().length],
    ["alike", "Look-Alikes", found.alike?.length ?? (found.alike === null ? "?" : "…")],
  ]
}

const cleaned = () => clean(found.a.groups, state)
/** The plain list the current tab would copy or download */
const listed = () => (state.tab === "clean" ? cleaned() : state.mode === "two" ? found[state.tab] : null)

const plain = (list) =>
  `<ol class="plain">${list.slice(0, MOST_ROWS).map((text) => `<li>${escape(text)}</li>`).join("")}</ol>` +
  (list.length > MOST_ROWS ? `<p class="note">Showing the first ${MOST_ROWS}. Copy and Download take all ${list.length.toLocaleString()}.</p>` : "")

const NOTHING = {
  repeats: "No repeats here. Every item appears once.",
  clean: "Nothing is left with this choice.",
  alike: "No likely typos found.",
  both: "The lists have nothing in common.",
  onlyA: "Everything in the first list is also in the second.",
  onlyB: "Everything in the second list is also in the first.",
}

function rowsFor(tab) {
  if (tab === "repeats") {
    const repeats = found.repeats.map((g, i) => ({ g, i })).sort((x, y) => y.g.items.length - x.g.items.length)
    return `<ul class="repeats">${repeats
      .slice(0, MOST_ROWS)
      .map(({ g, i }) => {
        const ways = [...new Set(g.items.map((item) => item.text))]
        return `<li><button type="button" data-find="${i}" title="Show each one in your list"><b class="times c${i % COLOURS}">${g.items.length}×</b><span>${escape(ways[0])}${ways.length > 1 ? `<small>also ${ways.slice(1, 5).map(escape).join(", ")}</small>` : ""}</span></button></li>`
      })
      .join("")}</ul>`
  }
  if (tab === "alike")
    return `<ul class="alike">${found.alike
      .slice(0, MOST_ROWS)
      .map(([x, y], i) => `<li><span><b>${escape(x.items[0].text)}</b> and <b>${escape(y.items[0].text)}</b></span><button type="button" data-join="${i}">Count As One</button></li>`)
      .join("")}</ul>`
  return plain(listed())
}

function draw() {
  const isEmpty = !found.a.items.length && !found.b?.items.length
  const tabs = tabsFor()
  if (!tabs.some(([key]) => key === state.tab)) state.tab = tabs[0][0]

  const extra = found.repeats?.reduce((sum, g) => sum + g.items.length - 1, 0)
  $("count").innerHTML = isEmpty
    ? "Paste a list to start the hunt"
    : state.mode === "one"
      ? `<b>${extra.toLocaleString()}</b> extra ${extra === 1 ? "copy" : "copies"} in ${many(found.a.items.length, "item")}`
      : `<b>${found.both.length.toLocaleString()}</b> in both lists`

  $("tabs").innerHTML = tabs
    .map(([key, name, n]) => `<button type="button" role="tab" id="tab-${key}" aria-controls="sheet" aria-selected="${key === state.tab}" tabindex="${key === state.tab ? 0 : -1}" data-tab="${key}">${name} <span>${n.toLocaleString()}</span></button>`)
    .join("")
  $("sheet").setAttribute("aria-labelledby", `tab-${state.tab}`)

  const total = tabs.find(([key]) => key === state.tab)[2]
  const isUnchecked = state.tab === "alike" && !found.alike
  const joined = state.tab === "alike" && state.same.size ? `<p class="note">${many(state.same.size, "pair")} counted as one. <button type="button" data-split>Undo</button></p>` : ""
  $("sheet").innerHTML = isEmpty
    ? `<div class="empty"><p>${state.mode === "one" ? "Repeats light up in your list, each in its own colour, as you type." : "See what two lists share, and what one of them is missing."}</p><button type="button" data-sample>Try An Example</button></div>`
    : joined + (isUnchecked ? `<p class="note">${found.alike === null ? "This list is too long to check for typos. Try up to 3,000 different items." : "Looking for typos…"}</p>` : total ? rowsFor(state.tab) : `<p class="note">${NOTHING[state.tab]}</p>`)

  const list = listed()
  const option = (name, now, choices) =>
    `<label class="pick">${name}<select data-set="${now}">${choices.map(([value, label]) => `<option value="${value}" ${state[now] === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>`
  $("save").hidden = isEmpty || !list
  $("save").innerHTML =
    isEmpty || !list
      ? ""
      : `${state.tab === "clean" ? option("Keep", "keep", [["first", "First Copy"], ["last", "Last Copy"], ["single", "Never Repeated"]]) + option("Order", "sort", [["none", "As It Was"], ["az", "A To Z"], ["most", "Most Repeated"]]) : ""}
         ${option("Write as", "join", [["same", "Same As Yours"], ["line", "One Per Line"], ["comma", "Commas"]])}
         <div class="save__buttons"><button type="button" class="main" data-copy ${list.length ? "" : "disabled"}>Copy List</button><button type="button" data-download ${list.length ? "" : "disabled"}>Download</button></div>`
}

/** The list as text, put together the way the person asked */
function output() {
  const separator = state.join === "same" ? found.a.separator : state.join
  return listed().join(SEPARATORS[separator]?.join ?? separator)
}

// ---------- Doing things ----------

/** Types into the box the way a person would, so Ctrl+Z still works */
function fill(id, value) {
  const { text } = boxes[id]
  text.focus()
  text.select()
  const typed = value ? document.execCommand("insertText", false, value) : document.execCommand("delete")
  if (!typed || text.value !== value) text.value = value
  text.setSelectionRange(0, 0)
  text.scrollTop = 0
  state.same.clear()
  hunt()
}

let lastFind = { key: null, n: -1 }
function findNext(index) {
  const g = found.repeats[index]
  lastFind = { key: g.key, n: lastFind.key === g.key ? (lastFind.n + 1) % g.items.length : 0 }
  const { start, end } = g.items[lastFind.n]
  const { text, glow } = boxes.a
  text.focus({ preventScroll: true })
  text.setSelectionRange(start, end)
  const mark = [...glow.querySelectorAll("mark")][found.repeats.flatMap((r) => r.items).filter((item) => item.start < start).length]
  if (mark) text.scrollTop = mark.offsetTop - text.clientHeight / 2
  if (text.getBoundingClientRect().bottom < 0 || text.getBoundingClientRect().top > innerHeight) text.scrollIntoView({ block: "center" })
}

async function openInto(id, file) {
  if (!file) return
  if (file.size > 5_000_000) return say("That file is over 5 MB, which is too big for this page.")
  const text = await file.text()
  if (text.includes("\0")) return say("That isn't a text file. Save it as .txt or .csv first.")
  fill(id, text.replaceAll("\r\n", "\n").trimEnd())
}

const say = (message) => ($("count").textContent = message)

let wait
for (const id of ["a", "b"]) {
  const { text } = boxes[id]
  text.addEventListener("input", () => {
    clearTimeout(wait)
    // Short lists update at once, long ones when the typing pauses
    if (text.value.length < 20_000) hunt()
    else wait = setTimeout(hunt, 250)
  })
  text.addEventListener("scroll", () => followScroll(id), { passive: true })
  new ResizeObserver(() => followScroll(id)).observe(text)
  const list = text.closest(".list")
  list.addEventListener("dragover", (e) => {
    if (!e.dataTransfer.types.includes("Files")) return
    e.preventDefault()
    list.classList.add("is-over")
  })
  list.addEventListener("dragleave", (e) => !list.contains(e.relatedTarget) && list.classList.remove("is-over"))
  list.addEventListener("drop", (e) => {
    list.classList.remove("is-over")
    if (!e.dataTransfer.files.length) return
    e.preventDefault()
    openInto(id, e.dataTransfer.files[0])
  })
}

let openFor = "a"
$("file").addEventListener("change", (e) => {
  openInto(openFor, e.target.files[0])
  e.target.value = ""
})

document.addEventListener("change", (e) => {
  const { name, value, dataset, id } = e.target
  if (name === "mode") {
    state.mode = value
    state.same.clear()
    document.body.dataset.mode = value
    document.querySelector('label[for="a"]').textContent = value === "one" ? "Your List" : "First List"
    hunt()
  } else if (dataset.set) {
    state[dataset.set] = value
    draw()
    $("save").querySelector(`[data-set="${dataset.set}"]`).focus()
  } else if (id === "separator") {
    $("custom").hidden = value !== "custom"
    if (value === "custom") $("custom").focus()
    hunt()
  } else if (["capitals", "accents", "punctuation"].includes(id)) {
    state.same.clear()
    hunt()
  }
})
$("custom").addEventListener("input", hunt)

document.addEventListener("click", async (e) => {
  const button = e.target.closest("button")
  if (!button) return
  const { open, clear, tab, find, join } = button.dataset
  if (open) {
    openFor = open
    $("file").click()
  } else if (clear) fill(clear, "")
  else if (tab) {
    state.tab = tab
    draw()
    $(`tab-${tab}`).focus()
  } else if (find) findNext(Number(find))
  else if (join) {
    const [x, y] = found.alike[Number(join)]
    state.same.set(y.key, x.key)
    hunt()
    $("sheet").focus()
  } else if ("split" in button.dataset) {
    state.same.clear()
    hunt()
  } else if ("sample" in button.dataset) {
    if (state.mode === "one") fill("a", SAMPLE.one)
    else SAMPLE.two.forEach((text, i) => fill(i ? "b" : "a", text))
  } else if ("copy" in button.dataset) {
    try {
      await navigator.clipboard.writeText(output())
      button.textContent = "Copied"
    } catch {
      button.textContent = "Copy Was Blocked"
    }
    setTimeout(() => (button.textContent = "Copy List"), 1600)
  } else if ("download" in button.dataset) {
    const url = URL.createObjectURL(new Blob([output()], { type: "text/plain" }))
    Object.assign(document.createElement("a"), { href: url, download: "Clean List.txt" }).click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
})

// Arrow keys move between the tabs
$("tabs").addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
  if (!step) return
  const tabs = [...$("tabs").children]
  tabs.at((tabs.indexOf(document.activeElement) + step) % tabs.length).click()
})

hunt()
