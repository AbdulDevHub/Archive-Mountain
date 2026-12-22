// Links To Bookmarks: turns pasted lines into a bookmarks file. Everything runs in the page.
const $ = (id) => document.getElementById(id)
const links = $("links")
const folder = $("folder")
const tree = $("tree")
const status = $("status")
const DRAFT = "links-to-bookmarks"

const EXAMPLE = `Learn Web Development | https://developer.mozilla.org/en-US/docs/Learn
https://caniuse.com

# Design
https://fonts.google.com
Colour Picker | https://oklch.com

# Reading
https://www.gutenberg.org/ebooks/1342`

// Browsers only decode these five when they import a bookmarks file, so no other codes are safe
const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }
const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => ENTITIES[c])

const BARE_SITE = /^[\w-]+(\.[\w-]+)*\.[a-z]{2,}(:\d+)?([/?#]\S*)?$/i
const FILE_NAME = /^[\w.-]+\.(html?|jsx?|tsx?|css|json|xml|md|txt|csv|pdf|docx?|xlsx?|pptx?|png|jpe?g|gif|svg|webp|zip|exe|py|java|php|mp[34])$/i

/** A full http(s) address, or null. "github.com/x" counts, plain words and file names do not */
function toUrl(text) {
  const full = /^https?:\/\//i.test(text) ? text : BARE_SITE.test(text) && !FILE_NAME.test(text) ? `https://${text}` : null
  try {
    return full && new URL(full).href
  } catch {
    return null
  }
}

/** Drops punctuation that belongs to the sentence around a link, such as "(https://x.com)." */
function trimLink(text) {
  let link = text.replace(/^(https?:\/\/[^/?#,]*),.*$/i, "$1")
  for (;;) {
    const unmatched = link.endsWith(")") && link.split(")").length > link.split("(").length
    if (!unmatched && !/[.,;:!?'\]]$/.test(link)) return link
    link = link.slice(0, -1)
  }
}

/** "https://site.com/my-page.html" becomes "My Page"; a bare site keeps its address */
function nameFrom(url) {
  const { hostname, pathname } = new URL(url)
  const site = hostname.replace(/^www\./, "")
  let last = pathname.split("/").filter(Boolean).pop() ?? ""
  try {
    last = decodeURIComponent(last)
  } catch {} // keep an oddly encoded name as it is
  const words = last.replace(/\.\w{2,5}$/, "").replace(/[-_+]+/g, " ").trim()
  if (!/[a-z]{2}/i.test(words)) return words ? `${site} ${words}` : site
  return words.replace(/(^|\s)\p{Ll}/gu, (c) => c.toUpperCase())
}

/** Every link on one line, as { url, name } */
function parseLine(raw) {
  const line = raw.trim().replace(/^[-*•]\s+/, "")
  // "Name | link" is also what a rename writes back, so it is read exactly
  const named = line.match(/^(?!https?:\/\/\S+\s+\|)(.*\S)\s+\|\s+(https?:\/\/\S+)$/i)
  if (named && toUrl(named[2])) return [{ url: toUrl(named[2]), name: named[1] }]
  if (/^#+\s/.test(line)) return []

  const markdown = [...line.matchAll(/\[([^\]]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)/gi)]
  if (markdown.length) return markdown.filter((m) => toUrl(m[2])).map((m) => ({ url: toUrl(m[2]), name: m[1].trim() }))

  let found = line.match(/https?:\/\/(?:(?!,(?:https?:|[A-Z]))[^\s<>"|])+/gi) ?? line.split(/[\s|,<>()"]+/)
  found = found.map(trimLink).filter(toUrl)
  if (found.length > 1) return found.map((f) => ({ url: toUrl(f), name: nameFrom(toUrl(f)) }))
  if (!found.length) return []
  const rest = line.replace(found[0], " ").replace(/^\d+[.)]\s+/, "").replace(/[(<["]\s*[)>\]"]/g, " ").replace(/\s+/g, " ").replace(/^[\s|,;:-]+|[\s|,;:.-]+$/g, "")
  return [{ url: toUrl(found[0]), name: /[\p{L}\p{N}]/u.test(rest) ? rest : nameFrom(toUrl(found[0])) }]
}

function parse(text) {
  const items = []
  const bad = []
  const seen = new Set()
  let repeats = 0
  let group = ""
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const links = parseLine(line)
    const heading = !links.length && line.match(/^#+\s+(.+)$/)
    if (heading) group = heading[1].trim()
    else if (!links.length) bad.push(line)
    for (const link of links) {
      if (seen.has(link.url)) repeats++
      else items.push({ ...link, group })
      seen.add(link.url)
    }
  }
  return { items, bad, repeats }
}

/** Rewrites the lines holding a link. `change` returns the link to keep, or null to remove it */
function rewrite(url, change) {
  links.value = links.value.split("\n").flatMap((line) => {
    const inside = parseLine(line)
    if (!inside.some((i) => i.url === url)) return [line]
    return inside.map((i) => (i.url === url ? change(i) : i)).filter(Boolean).map((i) => (i.name ? `${i.name} | ${i.url}` : i.url))
  }).join("\n")
}

function saveDraft() {
  try {
    localStorage.setItem(DRAFT, links.value)
  } catch {} // private windows may block storage; the tool still works
}

/** The Netscape bookmark format every browser imports. Links outside a folder come first */
function toFile(items, outer) {
  const now = Math.floor(Date.now() / 1000)
  const link = (i) => `<DT><A HREF="${escapeHtml(i.url)}" ADD_DATE="${now}">${escapeHtml(i.name)}</A>`
  const wrap = (title, lines) => [`<DT><H3 ADD_DATE="${now}">${escapeHtml(title)}</H3>`, "<DL><p>", ...lines, "</DL><p>"]
  const groups = Map.groupBy(items, (i) => i.group)
  let lines = (groups.get("") ?? []).map(link)
  for (const [title, inside] of groups) if (title) lines.push(...wrap(title, inside.map(link)))
  if (outer) lines = wrap(outer, lines)
  return ["<!DOCTYPE NETSCAPE-Bookmark-file-1>", '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">', "<TITLE>Bookmarks</TITLE>", "<H1>Bookmarks</H1>", "<DL><p>", ...lines, "</DL><p>", ""].join("\n")
}

const hue = (text) => [...text].reduce((h, c) => (h * 31 + c.codePointAt(0)) % 360, 7)
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`
let result = parse("")

function say(text, isBad = false) {
  status.textContent = text
  status.classList.toggle("bad", isBad)
}

function render() {
  result = parse(links.value)
  const { items, bad, repeats } = result
  const row = (i) => {
    const site = new URL(i.url).hostname.replace(/^www\./, "")
    return `<div class="item${i.group ? " in-folder" : ""}" data-url="${escapeHtml(i.url)}"><span class="tile" style="--hue:${hue(site)}" aria-hidden="true">${escapeHtml(site[0].toUpperCase())}</span><div><input value="${escapeHtml(i.name)}" aria-label="Name for ${escapeHtml(site)}" /><small>${escapeHtml(i.url)}</small></div><button type="button" aria-label="Remove ${escapeHtml(i.name)}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg></button></div>`
  }
  const groups = Map.groupBy(items, (i) => i.group)
  const heading = (title) => `<h3><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" /></svg>${escapeHtml(title)}</h3>`
  tree.innerHTML = items.length
    ? (groups.get("") ?? []).map(row).join("") + [...groups].filter(([t]) => t).map(([t, inside]) => heading(t) + inside.map(row).join("")).join("")
    : `<p class="empty">Your bookmarks show up here as you paste.</p>`
  $("save").disabled = !items.length
  const notes = []
  if (items.length) notes.push(`${plural(items.length, "bookmark")} ready.`)
  if (repeats) notes.push(`Skipped ${plural(repeats, "repeat")}.`)
  if (bad.length) notes.push(`${plural(bad.length, "line")} without a link, starting with “${bad[0].slice(0, 40)}”.`)
  say(notes.join(" "), bad.length > 0)
  saveDraft()
}

/** Clear and Try An Example replace the text, so Clear turns into Undo until the next edit */
let undo = ""
function offerUndo(text) {
  undo = text
  $("clear").textContent = text ? "Undo" : "Clear"
}

function setText(text) {
  links.value = text
  render()
  links.focus()
}

links.addEventListener("input", () => {
  offerUndo("")
  render()
})

// Links copied from a page arrive as HTML: keep each link's own text as its name
links.addEventListener("paste", (event) => {
  const html = event.clipboardData.getData("text/html")
  const plain = event.clipboardData.getData("text/plain")
  if (!html || /https?:\/\//i.test(plain)) return
  const anchors = [...new DOMParser().parseFromString(html, "text/html").querySelectorAll('a[href^="http"]')]
  if (!anchors.length) return
  event.preventDefault()
  const lines = anchors.map((a) => {
    const name = a.textContent.replace(/[\s|]+/g, " ").trim()
    return name ? `${name} | ${a.href}` : a.href
  })
  const before = links.value.slice(0, links.selectionStart)
  const after = links.value.slice(links.selectionEnd)
  const text = (before && !before.endsWith("\n") ? "\n" : "") + lines.join("\n") + (after.startsWith("\n") ? "" : "\n")
  links.setRangeText(text, links.selectionStart, links.selectionEnd, "end")
  render()
})

tree.addEventListener("input", (event) => {
  const { url } = event.target.closest(".item").dataset
  const name = event.target.value.trim()
  result.items.find((i) => i.url === url).name = name || nameFrom(url)
  offerUndo("")
  rewrite(url, (i) => ({ ...i, name })) // the name lives in the text, so it survives a reload
  saveDraft()
})

tree.addEventListener("click", (event) => {
  const button = event.target.closest("button")
  if (!button) return
  const { url } = button.closest(".item").dataset
  const at = [...tree.querySelectorAll("button")].indexOf(button)
  rewrite(url, () => null)
  offerUndo("")
  render()
  const left = tree.querySelectorAll("button")
  ;(left[Math.min(at, left.length - 1)] ?? links).focus()
})

$("example").addEventListener("click", () => {
  const before = links.value
  setText(EXAMPLE)
  offerUndo(before === EXAMPLE ? "" : before)
})
$("clear").addEventListener("click", () => {
  const [before, restore] = [links.value, undo]
  setText(restore)
  offerUndo(restore ? "" : before)
})
$("save").addEventListener("click", () => {
  const file = new Blob([toFile(result.items, folder.value.trim())], { type: "text/html" })
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: "bookmarks.html" })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  say(`Saved bookmarks.html with ${plural(result.items.length, "bookmark")}. Import steps are below.`)
})

try {
  links.value = localStorage.getItem(DRAFT) ?? ""
} catch {}
render()
