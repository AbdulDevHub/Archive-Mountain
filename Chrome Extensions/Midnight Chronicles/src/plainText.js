// Plain .txt stories (the Midnight Passages format): an optional header, a line of "=", the story.
//
//   Title: Batteries Not Included
//   Description: I hate it when the batteries die.
//   ==================================================
//
// They become the same markdown the rest of the app reads.

const KEY = /^\s*(title|author|description|url)\s*:\s?(.*)$/i
const RULE = /^\s*={3,}\s*$/
const SCENE = /^[\s*\-_=~#•·.+–—]{3,}$/
const NUMBER = "(?:\\d+|[ivxlc]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)"
const CHAPTER = new RegExp(`^(?:(?:chapter|part)\\s+${NUMBER}(?:\\s*[-–—:.|]\\s*\\S.{0,70})?|prologue|epilogue)\\.?$`, "i")

/** Whether the lines above a rule are a header, not a story with a scene break: each part starts with a key. */
const isHeader = (lines) => {
  const parts = lines.filter((l, i) => l.trim() && !lines[i - 1]?.trim())
  return parts.length > 0 && parts.every((l) => KEY.test(l))
}

/** Splits off the header. Returns { meta, lines }. */
function header(lines, ruled = true) {
  let from = 0
  let to = ruled ? lines.slice(0, 80).findIndex((l) => RULE.test(l)) : -1
  let rest = to + 1
  if (to < 0) {
    // No rule: a run of "Key: value" lines that ends at the first blank one.
    from = lines.findIndex((l) => l.trim())
    if (from < 0 || !KEY.test(lines[from])) return { meta: {}, lines }
    to = rest = from
    while (to < lines.length && lines[to].trim()) rest = ++to
  } else if (!isHeader(lines.slice(0, to))) return header(lines, false)
  const meta = {}
  let key = ""
  for (const line of lines.slice(from, to)) {
    const m = line.match(KEY)
    if (m) meta[(key = m[1].toLowerCase())] = m[2].trim()
    else if (key && line.trim()) meta[key] = `${meta[key]} ${line.trim()}`.trim()
  }
  return { meta, lines: lines.slice(rest) }
}

/** { meta, body }: the header's fields and the story as markdown, one blank line between paragraphs. */
export function fromPlainText(text) {
  const { meta, lines } = header(text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n"))
  const out = []
  let open = false // the last paragraph may go on
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) open = false
    else if (SCENE.test(line)) {
      out.push("***")
      open = false
    } else if (CHAPTER.test(line)) {
      out.push(`## ${line.replace(/\.$/, "")}`)
      open = false
    } else if (open && !/[.!?…:;"'”’)\]*_]$/.test(out.at(-1)) && /^\p{Ll}/u.test(line)) out[out.length - 1] += ` ${line}` // a line wrapped by hand
    else {
      out.push(line.replace(/^(\d+)([.)])(?=\s)/, "$1\\$2").replace(/^([-+*])(?=\s)/, "\\$1")) // "1984. It was cold." is no list
      open = true
    }
  }
  return { meta, body: out.join("\n\n") }
}

/** Reads a story file as text. Windows tools often save .txt as UTF-16. */
export async function readText(file) {
  if (!file.arrayBuffer) return file.text()
  const bytes = new Uint8Array(await file.arrayBuffer())
  const wide = bytes[0] === 0xff && bytes[1] === 0xfe ? "utf-16le" : bytes[0] === 0xfe && bytes[1] === 0xff ? "utf-16be" : "utf-8"
  return new TextDecoder(wide).decode(bytes)
}
