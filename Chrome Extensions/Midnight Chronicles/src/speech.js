// Turns a story's blocks into passages to read aloud, and finds a passage again on the page.
//
// A passage is a sentence (or a few very short ones) in one block: { block, start, end, text, pause }.
// start/end are positions in readText(block element), so the same numbers work on the hidden flow
// and on any visible page. That lets the reader highlight a passage without touching its HTML.

export const SPEECH_VERSION = 1 // part of the saved audio's key; bump it when the splitting changes

const MAX = 280 // the voice cuts off long texts, and sounds worse on them
const SHORT = 60 // passages shorter than this take the next sentence along
const TINY = 25 // a sentence this short joins the one before it
const PAUSE = { sentence: 0.08, line: 0.4, paragraph: 0.6, chapter: 0.9, scene: 0.9 } // seconds of silence after a passage

const ABBREVIATIONS = new Set(
  "mr mrs ms dr prof sr jr st mt vs etc fig gen col lt sgt capt rev hon inc ltd co jan feb mar apr jun jul aug sep sept oct nov dec e.g i.e a.m p.m".split(" "),
)
const TERMINATORS = ".!?…"
const CLOSERS = "\"'”’)]»"
const LINE = /^(P|LI|H\d|DIV)$/

/** An element's text, with line breaks between lines, and where each text node starts in it. */
export function readText(el) {
  const parts = []
  let text = ""
  const newLine = () => {
    if (text && !text.endsWith("\n")) text += "\n"
  }
  const walk = (parent) => {
    for (const node of parent.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        parts.push({ node, start: text.length })
        text += node.data
      } else if (node.nodeName === "BR") text += "\n"
      else {
        const line = LINE.test(node.nodeName)
        if (line) newLine()
        walk(node)
        if (line) newLine()
      }
    }
  }
  walk(el)
  return { text, parts }
}

/** A DOM range over positions start..end of readText(el), or null. */
export function rangeIn(el, start, end) {
  const { parts } = readText(el)
  const from = parts.findLast((p) => p.start <= start)
  const to = parts.findLast((p) => p.start < end)
  if (!from || !to) return null
  const range = document.createRange()
  range.setStart(from.node, Math.min(start - from.start, from.node.length))
  range.setEnd(to.node, Math.min(end - to.start, to.node.length))
  return range
}

function isAbbreviation(text, dot) {
  let k = dot - 1
  while (k >= 0 && /[A-Za-z.]/.test(text[k])) k--
  const token = text.slice(k + 1, dot)
  return !!token && (ABBREVIATIONS.has(token.toLowerCase()) || /^([A-Za-z]\.)*[A-Za-z]$/.test(token)) // "J." "U.S."
}

/** Sentences of one line as [start, end] pairs. */
export function sentences(text) {
  const out = []
  let start = text.search(/\S/)
  if (start < 0) return out
  for (let i = start; i < text.length; i++) {
    if (!TERMINATORS.includes(text[i])) continue
    let end = i
    while (TERMINATORS.includes(text[end + 1] || " ")) end++
    const single = text[i] === "." && end === i
    while (CLOSERS.includes(text[end + 1] || " ")) end++
    if (end + 1 < text.length && !/\s/.test(text[end + 1])) {
      i = end // "3.14", "example.com"
      continue
    }
    let next = end + 1
    while (next < text.length && /\s/.test(text[next])) next++
    // '"Stop!" he said.' and "Mr. Hill" go on.
    if (next < text.length && (/\p{Ll}/u.test(text[next]) || (single && isAbbreviation(text, i)))) {
      i = end
      continue
    }
    out.push([start, end + 1])
    start = next
    i = next - 1
  }
  if (start < text.length) out.push([start, text.trimEnd().length])
  return out
}

/** Cuts a long sentence after a comma or dash where it can, else at a space. */
function cutLong(text, [start, end]) {
  const out = []
  while (end - start > MAX) {
    const window = text.slice(start, start + MAX)
    const clause = [...window.matchAll(/[,;:–—]\s/g)].at(-1)?.index
    const space = window.lastIndexOf(" ")
    const cut = clause > MAX / 4 ? clause + 1 : space > 0 ? space : MAX
    out.push([start, start + cut])
    start += cut
    while (start < end && /\s/.test(text[start])) start++
  }
  if (start < end) out.push([start, end])
  return out
}

function passagesOfLine(line) {
  const out = []
  for (const s of sentences(line)) {
    const last = out.at(-1)
    const joins = last && (last[1] - last[0] < SHORT || s[1] - s[0] < TINY) && s[1] - last[0] <= MAX
    if (joins) last[1] = s[1]
    else out.push(...cutLong(line, s))
  }
  return out
}

const spoken = (text) => text.replace(/[\u200B-\u200D\uFEFF\u2060\u00AD]/g, "").replace(/\s+/g, " ").trim()

/** Every passage of a book, in reading order. `blocks` come from parseStory. */
export function passagesOf(blocks) {
  const out = []
  const holder = document.createElement("template")
  blocks.forEach((b, block) => {
    if (b.kind === "hr") {
      if (out.length) out.at(-1).pause = PAUSE.paragraph + PAUSE.scene
      return
    }
    holder.innerHTML = b.html
    const { text } = readText(holder.content.firstElementChild)
    const before = out.length
    for (const line of text.matchAll(/[^\n]+/g)) {
      const first = out.length
      for (const [s, e] of passagesOfLine(line[0])) {
        const words = spoken(line[0].slice(s, e))
        if (/[\p{L}\p{N}]/u.test(words)) out.push({ block, start: line.index + s, end: line.index + e, text: words, pause: PAUSE.sentence })
      }
      if (out.length > first) out.at(-1).pause = PAUSE.line
    }
    if (out.length > before) out.at(-1).pause = b.kind === "chapter" ? PAUSE.chapter : PAUSE.paragraph
  })
  return out
}
