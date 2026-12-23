// Story parsing: frontmatter, chapters/taglines, a small markdown renderer for prose, word counts.
// Plain .txt stories are turned into markdown first (plainText.js).
// Output blocks are what the reader lays out; each block carries its word count so progress can be
// stored as a block index (layout-independent) and shown as a percentage.

import { fromPlainText } from "./plainText.js"

const WORD = /[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu

export const countWords = (text) => (text.match(WORD) || []).length

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])
}

/** Splits `---\nkey: value\n---` frontmatter from the body. Supports quoted values and `>`/`|` blocks. */
export function parseFrontmatter(text) {
  const src = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n")
  const match = src.match(/^---[ \t]*\n([\s\S]*?)\n(?:---|\.\.\.)[ \t]*(?:\n|$)/)
  if (!match) return { meta: {}, body: src }
  const meta = {}
  const lines = match[1].split("\n")
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/)
    if (!m) continue
    const key = m[1].toLowerCase()
    let value = m[2].trim()
    if (/^[>|][+-]?$/.test(value)) {
      const folded = value[0] === ">"
      const parts = []
      while (i + 1 < lines.length && (/^\s+\S/.test(lines[i + 1]) || lines[i + 1].trim() === "")) parts.push(lines[++i].trim())
      value = folded ? parts.join(" ").replace(/\s+/g, " ").trim() : parts.join("\n").trim()
    } else if (/^(["']).*\1$/.test(value)) {
      value = value.slice(1, -1)
    }
    meta[key] = value
  }
  return { meta, body: src.slice(match[0].length) }
}

const LABEL_WORD = /^(chapter|ch\.|part|book|act|episode|section|volume|prologue|epilogue|interlude|afterword|foreword|\d+|[ivxlcdm]+)\b/i

/** "Chapter 1 - The Name" → { label: "Chapter 1", name: "The Name" }. */
export function splitChapterHeading(text) {
  const t = text.trim()
  const m = t.match(/^(.+?)\s*(?:\s[-–—|]\s|:\s|\.\s)\s*(.+)$/)
  if (m && LABEL_WORD.test(m[1]) && m[1].split(/\s+/).length <= 3) return { label: m[1].trim(), name: m[2].trim() }
  if (LABEL_WORD.test(t) && t.split(/\s+/).length <= 3) return { label: t, name: "" }
  return { label: "", name: t }
}

// ---------------------------------------------------------------------------
// Inline markdown
// ---------------------------------------------------------------------------

export function inline(text) {
  const codes = []
  let s = text.replace(/`([^`]+)`/g, (_, code) => `\u0000${codes.push(code) - 1}\u0000`)
  s = s.replace(/<br\s*\/?>/gi, "\u0001")
  s = escapeHtml(s)
  s = s
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*\*(?=\S)([\s\S]*?\S)\*\*\*/g, "<strong><em>$1</em></strong>")
    .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^\w])__(?=\S)([\s\S]*?\S)__(?!\w)/g, "$1<strong>$2</strong>")
    .replace(/\*(?=\S)([\s\S]*?\S)\*/g, "<em>$1</em>")
    .replace(/(^|[^\w])_(?=\S)([\s\S]*?\S)_(?!\w)/g, "$1<em>$2</em>")
    .replace(/~~(?=\S)([\s\S]*?\S)~~/g, "<s>$1</s>")
    .replace(/(\S) ?--(?!-) ?(?=\S)/g, "$1—")
    .replace(/\\([\\`*_{}[\]()#+\-.!~|])/g, "$1")
  s = s.replace(/\u0001/g, "<br>")
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${escapeHtml(codes[i])}</code>`)
}

// ---------------------------------------------------------------------------
// Blocks
// ---------------------------------------------------------------------------

const HR = /^\s*([-*_~])(\s*\1){2,}\s*$/
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/
const NO_INDENT_AFTER = new Set(["hr", "h", "quote", "list", "pre"])
const LIST = /^\s*([-*+]|\d+[.)])\s+(.*)$/

function headingLevels(lines) {
  const levels = []
  let fence = false
  for (const line of lines) {
    if (/^\s*```/.test(line)) fence = !fence
    const m = !fence && line.match(HEADING)
    if (m) levels.push(m[1].length)
  }
  return levels
}

/**
 * Parses a story. Returns metadata plus `blocks` ([{ kind, html, words }]) and `chapters`
 * ([{ label, name, tagline, block }]). `fileName` provides the title fallback.
 */
export function parseStory(text, fileName = "Untitled.md") {
  const { meta, body } = /\.txt$/i.test(fileName) ? fromPlainText(text) : parseFrontmatter(text)
  let lines = body.split("\n")

  // A lone leading "# Title" is the book title, not a chapter.
  let title = meta.title || ""
  const firstContent = lines.findIndex((l) => l.trim() !== "")
  const levels = headingLevels(lines)
  if (firstContent >= 0) {
    const h = lines[firstContent].match(HEADING)
    if (h && h[1].length === 1 && levels.filter((l) => l === 1).length === 1) {
      if (!title) title = h[2]
      lines = lines.slice(firstContent + 1)
      levels.splice(levels.indexOf(1), 1)
    }
  }
  const chapterLevel = levels.length ? Math.min(...levels) : 0
  const blocks = []
  const chapters = []
  let para = []
  let pendingChapter = null // waiting to see if a tagline follows
  let firstAfterOpener = true

  const pushBlock = (kind, html, plain) => {
    flushChapter()
    const words = countWords(plain)
    // Indent rules are baked in as classes (not CSS sibling selectors) because the reader
    // renders each page's blocks on their own and must lay them out exactly as in the full flow.
    if (kind === "p" && firstAfterOpener) html = html.replace(/^<p>/, '<p class="first">')
    else if (kind === "p" && blocks.length && NO_INDENT_AFTER.has(blocks[blocks.length - 1].kind)) html = html.replace(/^<p>/, '<p class="noindent">')
    if (kind === "p") firstAfterOpener = false
    blocks.push({ kind, html, words })
  }
  const flushPara = () => {
    if (!para.length) return
    const raw = para.map((l, i) => (i < para.length - 1 && (/ {2,}$/.test(l) || /\\$/.test(l)) ? l.replace(/\\$|\s+$/, "") + "<br>" : l.trim())).join(" ")
    para = []
    pushBlock("p", `<p>${inline(raw)}</p>`, raw)
  }
  const flushChapter = () => {
    if (!pendingChapter) return
    const c = pendingChapter
    pendingChapter = null
    chapters.push({ label: c.label, name: c.name, tagline: c.tagline, block: blocks.length })
    const parts = []
    if (c.label) parts.push(`<p class="ch-label">${inline(c.label)}</p>`)
    if (c.name) parts.push(`<h2 class="ch-name">${inline(c.name)}</h2>`)
    parts.push('<span class="ch-rule" aria-hidden="true"></span>')
    if (c.tagline) parts.push(`<p class="ch-tag">${inline(c.tagline)}</p>`)
    blocks.push({ kind: "chapter", html: `<header class="chapter">${parts.join("")}</header>`, words: countWords(`${c.label} ${c.name} ${c.tagline}`) })
    firstAfterOpener = true
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (/^\s*```/.test(line)) {
      flushPara()
      const fence = line.trim().slice(0, 3)
      const code = []
      while (i + 1 < lines.length && !lines[i + 1].trim().startsWith(fence)) code.push(lines[++i])
      i++
      pushBlock("pre", `<pre>${escapeHtml(code.join("\n"))}</pre>`, code.join(" "))
      continue
    }
    if (line.trim() === "") {
      flushPara()
      continue
    }
    const h = line.match(HEADING)
    if (h) {
      flushPara()
      const level = h[1].length
      const text = h[2]
      if (level === chapterLevel) {
        flushChapter()
        pendingChapter = { ...splitChapterHeading(text), tagline: "" }
      } else if (pendingChapter && level === chapterLevel + 1 && !pendingChapter.tagline) {
        pendingChapter.tagline = text
      } else {
        pushBlock("h", `<h3>${inline(text)}</h3>`, text)
      }
      continue
    }
    if (HR.test(line)) {
      flushPara()
      pushBlock("hr", '<p class="scene" aria-label="Scene break">* * *</p>', "")
      continue
    }
    if (/^\s*>/.test(line)) {
      flushPara()
      const quote = [line.replace(/^\s*>\s?/, "")]
      while (i + 1 < lines.length && /^\s*>/.test(lines[i + 1])) quote.push(lines[++i].replace(/^\s*>\s?/, ""))
      const paras = quote.join("\n").split(/\n\s*\n/).map((p) => `<p>${inline(p.replace(/\n/g, " "))}</p>`)
      pushBlock("quote", `<blockquote>${paras.join("")}</blockquote>`, quote.join(" "))
      continue
    }
    const li = line.match(LIST)
    if (li && !para.length) {
      const ordered = /\d/.test(li[1])
      const items = [li[2]]
      while (i + 1 < lines.length) {
        const next = lines[i + 1].match(LIST)
        if (next) items.push(next[2])
        else if (/^\s{2,}\S/.test(lines[i + 1])) items[items.length - 1] += " " + lines[i + 1].trim()
        else break
        i++
      }
      const tag = ordered ? "ol" : "ul"
      pushBlock("list", `<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join("")}</${tag}>`, items.join(" "))
      continue
    }
    para.push(line)
  }
  flushPara()
  flushChapter()
  blocks.push({ kind: "end", html: '<p class="the-end">The End</p>', words: 0 })

  const wordCount = blocks.reduce((n, b) => n + b.words, 0)
  return {
    title: (title || fileName.replace(/\.(md|markdown|txt)$/i, "")).trim(),
    author: (meta.author || "").trim() || "Unknown author",
    description: (meta.description || meta.summary || "").trim(),
    wordCount,
    chapters,
    blocks,
  }
}

/** Library metadata only (no rendered blocks). */
export function storyMeta(text, fileName) {
  const { title, author, description, wordCount, chapters } = parseStory(text, fileName)
  return { title, author, description, wordCount, chapters: chapters.map(({ label, name, tagline }) => ({ label, name, tagline })) }
}

export const readingMinutes = (words) => Math.max(1, Math.round(words / 240))

export function formatDuration(minutes) {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

export const formatWords = (n) => `${n.toLocaleString("en-US")} words`
