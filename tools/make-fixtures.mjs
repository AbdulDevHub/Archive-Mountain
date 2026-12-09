// Generates test stories (1k–80k words, with and without chapters/taglines/frontmatter) and
// author pictures into tests/fixtures/library/. Deterministic, so tests can assert word counts.
import { mkdir, writeFile, rm } from "node:fs/promises"
import { deflateSync } from "node:zlib"

const ROOT = "tests/fixtures/library"

let seed = 42
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)]

const WORDS = (
  "the lantern river night window old house quiet silver road morning she he they walked whispered remembered " +
  "across under beyond through glass harbor letter mother brother stranger garden winter summer rain light shadow " +
  "slowly softly carefully again never always almost because while before after into over beneath hollow door " +
  "stairs candle map compass ash salt star field forest bridge tower bell clock dream promise secret voice hand"
).split(" ")

function sentence() {
  const n = 6 + Math.floor(rand() * 14)
  const words = Array.from({ length: n }, () => pick(WORDS))
  if (rand() < 0.12) words[Math.floor(n / 2)] = `*${words[Math.floor(n / 2)]}*`
  words[0] = words[0][0].toUpperCase() + words[0].slice(1)
  return words.join(" ") + pick([".", ".", ".", "?", "!", "…"])
}

/** Paragraphs totalling exactly `target` words (counted the same way the app does). */
function prose(target) {
  const paras = []
  let count = 0
  while (count < target) {
    const sentences = []
    const want = 40 + Math.floor(rand() * 90)
    let pc = 0
    while (pc < want && count + pc < target) {
      let s = sentence()
      const words = s.split(" ")
      const room = target - count - pc
      if (words.length > room) s = words.slice(0, room).join(" ") + "."
      sentences.push(s)
      pc += Math.min(words.length, room)
    }
    paras.push(sentences.join(" "))
    count += pc
    if (rand() < 0.04 && count < target) paras.push("* * *")
  }
  return paras.join("\n\n")
}

function storyWithChapters({ title, author, description, chapters, wordsPerChapter, taglines }) {
  const parts = [`---\ntitle: ${title}\nauthor: ${author}\ndescription: ${description}\n---\n`]
  for (let i = 1; i <= chapters; i++) {
    parts.push(`## Chapter ${i} - ${pick(["The", "A"])} ${cap(pick(WORDS))} ${cap(pick(WORDS))}\n`)
    if (taglines) parts.push(`### ${sentence()}\n`)
    parts.push(prose(wordsPerChapter) + "\n")
  }
  return parts.join("\n")
}
const cap = (w) => w[0].toUpperCase() + w.slice(1)

// --- tiny PNG encoder -------------------------------------------------------
const CRC = new Int32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c
})
const crc32 = (buf) => {
  let c = -1
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length)
  out.writeUInt32BE(data.length, 0)
  out.write(type, 4, "ascii")
  data.copy(out, 8)
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length)
  return out
}
function png(size, colourAt) {
  const raw = Buffer.alloc(size * (size * 3 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const [r, g, b] = colourAt(x / size, y / size)
      const o = y * (size * 3 + 1) + 1 + x * 3
      raw[o] = r
      raw[o + 1] = g
      raw[o + 2] = b
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))])
}
// A simple "portrait": head and shoulders on a gradient.
const portrait = (hue) => (x, y) => {
  const head = (x - 0.5) ** 2 + (y - 0.4) ** 2 < 0.03
  const body = (x - 0.5) ** 2 / 0.12 + (y - 1.02) ** 2 / 0.16 < 1
  if (head || body) return [240, 226, 205]
  return [Math.round(40 + 120 * y), Math.round(hue * 0.6 + 40 * x), Math.round(140 + 80 * (1 - y))]
}

// --- write -----------------------------------------------------------------
export const FIXTURES = {
  "The Lantern Keeper.md": storyWithChapters({ title: "The Lantern Keeper", author: "Ada Marlowe", description: "A keeper of lights waits for a ship that never comes.", chapters: 2, wordsPerChapter: 600, taglines: true }),
  "Salt and Starlight.md": storyWithChapters({ title: "Salt and Starlight", author: "Ines Duarte", description: "Two sisters map a coastline that keeps changing.", chapters: 5, wordsPerChapter: 2000, taglines: false }),
  "The Long Quiet.md": `---\ntitle: The Long Quiet\nauthor: Theo Lind\ndescription: >\n  A winter in a mountain town,\n  told without a single chapter break.\n---\n\n${prose(30000)}\n`,
  "Cartographer of Ash.md": storyWithChapters({ title: "Cartographer of Ash", author: "Ada Marlowe", description: "An epic about the last map-maker of a burning empire.", chapters: 20, wordsPerChapter: 4000, taglines: true }),
  "untitled draft.md": prose(3000) + "\n",
}

await rm(ROOT, { recursive: true, force: true })
await mkdir(`${ROOT}/profile`, { recursive: true })
for (const [name, text] of Object.entries(FIXTURES)) await writeFile(`${ROOT}/${name}`, text)
await writeFile(`${ROOT}/notes.txt`, "not a story")
await writeFile(`${ROOT}/profile/Ada Marlowe.png`, png(96, portrait(200)))
await writeFile(`${ROOT}/profile/ines duarte.png`, png(96, portrait(90)))

// A fuller shelf for screenshots: many short-to-long stories.
const SHELF = "tests/fixtures/shelf"
await rm(SHELF, { recursive: true, force: true })
await mkdir(`${SHELF}/profile`, { recursive: true })
const titles = [
  "Paper Moons", "The Glass Orchard", "Nine Bells for Winter", "Harbor of Small Hours", "A Map of Quiet Things", "The Salt Archive",
  "Letters to the Lighthouse", "Under the Copper Sky", "The Clockmaker's Daughter", "Ember Roads", "Where the River Sleeps", "The Hollow Crown of Ys",
  "Static and Stars", "Fieldnotes from Nowhere", "The Ninth Lantern", "Ashfall", "Midnight in the Atlas", "The Weaver of Storms",
  "Thin Places", "The Last Good Summer", "Silverline", "A Door in the Rain", "The Cartographer's Apprentice", "Night Ferry",
]
const authors = ["Ada Marlowe", "Ines Duarte", "Theo Lind", "Mara Quill", "Jonah Vale", "Priya Anand"]
const sizes = [1200, 2400, 5200, 6800, 9000, 12000, 15500, 18000, 22000, 27000, 33000, 38000, 41000, 52000, 64000, 78000]
for (const [i, title] of titles.entries()) {
  const words = sizes[(i * 7) % sizes.length]
  const chapters = words < 4000 ? 0 : Math.max(2, Math.round(words / 4000))
  const author = authors[i % authors.length]
  const text = chapters
    ? storyWithChapters({ title, author, description: sentence() + " " + sentence(), chapters, wordsPerChapter: Math.round(words / chapters), taglines: i % 2 === 0 })
    : `---\ntitle: ${title}\nauthor: ${author}\ndescription: ${sentence()}\n---\n\n${prose(words)}\n`
  await writeFile(`${SHELF}/${title}.md`, text)
}
await writeFile(`${SHELF}/profile/Ada Marlowe.png`, png(96, portrait(200)))
await writeFile(`${SHELF}/profile/Mara Quill.png`, png(96, portrait(40)))
console.log("Fixtures written to tests/fixtures/")
