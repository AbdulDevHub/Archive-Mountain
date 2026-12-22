// Builds the demo library in demo/: nine public-domain books from Project Gutenberg as story files,
// chosen so every cover series (length) shows up, plus library.json with their details so the
// shelf can be drawn before any book is downloaded.
//
// Usage: node tools/make-demo.mjs [cacheDir]   (cacheDir keeps the downloads between runs)

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { storyMeta } from "../src/story.js"

const cache = process.argv[2] || join(tmpdir(), "midnight-demo-books")
mkdirSync(cache, { recursive: true })

const SMALL = /^(a|an|and|at|by|for|from|how|in|of|on|or|the|to|with)$/i
const titleCase = (text) =>
  text
    .replace(/\.$/, "")
    .split(" ")
    .map((w, i, all) => (i && i < all.length - 1 && SMALL.test(w) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1)))
    .join(" ")

// from/to: the lines just before and after the story. chapter: matches a heading line; a heading
// whose name sits on the next line uses `nextLine`. swap: dated words changed for a public page.
const BOOKS = [
  { id: 3707, title: "The Last Leaf", author: "O. Henry", description: "Johnsy has decided to go when the last ivy leaf falls outside her window.", from: /^THE LAST LEAF$/, to: /^THE COUNT AND THE WEDDING GUEST$/, skip: 1 },
  { id: 269, title: "The Open Window", author: "Saki", description: "A nervous visitor hears why the French window is always left open.", from: /^THE OPEN WINDOW$/, to: /^THE TREASURE SHIP$/ },
  { id: 236, title: "Rikki-Tikki-Tavi", author: "Rudyard Kipling", description: "A young mongoose goes to war with the cobras in the garden.", from: /^“Rikki-Tikki-Tavi”$/, to: /^Darzee’s Chant$/ },
  { id: 1661, title: "The Red-Headed League", author: "Arthur Conan Doyle", description: "Sherlock Holmes looks into a very well-paid job that is only open to men with red hair.", from: /^II\. THE RED-HEADED LEAGUE$/, to: /^III\. A CASE OF IDENTITY$/ },
  { id: 1661, title: "The Blue Carbuncle", author: "Arthur Conan Doyle", description: "A lost hat and a goose lead Sherlock Holmes to a stolen jewel.", from: /^VII\. THE ADVENTURE OF THE BLUE CARBUNCLE$/, to: /^VIII\. THE ADVENTURE OF THE SPECKLED BAND$/ },
  { id: 55, title: "The Wonderful Wizard of Oz", author: "L. Frank Baum", description: "A cyclone drops Dorothy and her dog in a strange land, and the way home starts on a yellow brick road.", from: /^Chapter I$/, keepFirst: true, chapter: /^Chapter ([IVX]+)$/, nextLine: true },
  { id: 11, title: "Alice's Adventures in Wonderland", author: "Lewis Carroll", description: "Alice follows a rabbit in a waistcoat down a hole, and nothing makes sense after that.", from: /^CHAPTER I\.$/, keepFirst: true, to: /^THE END$/, chapter: /^CHAPTER ([IVX]+)\.$/, nextLine: true },
  { id: 1874, title: "The Railway Children", author: "E. Nesbit", description: "Three children move to a cottage by the railway line and wait for their father to come home.", from: /^Chapter I\. /, keepFirst: true, chapter: /^Chapter ([IVX]+)\. (.+)$/, swap: [["been a Jap.", "been Japanese."], ["But the Japs didn't", "But the Japanese didn't"], ["side of the Japs?", "side of the Japanese?"]] },
  { id: 271, title: "Black Beauty", author: "Anna Sewell", description: "A horse tells the story of his life, from a quiet meadow to the streets of London.", from: /^Part I$/, keepFirst: true, chapter: /^(\d\d) (.+)$/, drop: /^Part [IV]+$/, swap: [["how is your little Darkie?” I was a dull black, so he called me Darkie; then he", "how is your little one?” Then he"], ["“Good-by, Darkie; be", "“Good-by; be"]] },
]

async function download(id) {
  const file = join(cache, `${id}.txt`)
  if (!existsSync(file)) {
    const res = await fetch(`https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`)
    if (!res.ok) throw new Error(`Book ${id}: ${res.status}`)
    writeFileSync(file, await res.text())
  }
  // Only the story itself is used, never Project Gutenberg's own header, footer or name
  const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
  return text.slice(text.indexOf("\n", text.indexOf("*** START OF")) + 1, text.indexOf("*** END OF"))
}

const ROMAN = { I: 1, V: 5, X: 10 }
const toNumber = (n) => (/^\d+$/.test(n) ? Number(n) : [...n].reduce((sum, c, i) => sum + (ROMAN[c] < ROMAN[n[i + 1]] ? -ROMAN[c] : ROMAN[c]), 0))

function toMarkdown(text, book) {
  const body = text.replace(/\[(?:Illustration|Footnote|later editions)[^\]]*\]/g, "")
  let lines = body.split("\n").map((l) => l.trimEnd())
  let start = lines.findIndex((l) => book.from.test(l))
  if (book.skip) start = lines.findIndex((l, i) => i > start && book.from.test(l)) // past the contents list
  const end = book.to ? lines.findIndex((l, i) => i > start && book.to.test(l)) : lines.length
  if (start < 0 || end < 0) throw new Error(`${book.title}: story not found`)
  lines = lines.slice(start + (book.keepFirst ? 0 : 1), end)

  const out = []
  const paragraphs = []
  for (let i = 0; i < lines.length; i++) {
    const heading = book.chapter && lines[i].match(book.chapter)
    if (heading) {
      const name = book.nextLine ? lines[++i].trim() : heading[2]
      paragraphs.push([`## Chapter ${toNumber(heading[1])} - ${titleCase(name)}`])
    } else if (!lines[i] || book.drop?.test(lines[i])) paragraphs.push([])
    else if (paragraphs.length && paragraphs.at(-1).length && !paragraphs.at(-1)[0].startsWith("## ")) paragraphs.at(-1).push(lines[i])
    else paragraphs.push([lines[i]])
  }
  for (const p of paragraphs.filter((p) => p.length)) {
    const verse = p.length > 1 && p.every((l) => /^ {3,}\S/.test(l))
    if (verse) out.push(p.map((l, i) => `> ${l.trim()}${i < p.length - 1 ? "<br>" : ""}`).join("\n"))
    else if (/^\s*(\*\s*){3,}$/.test(p[0])) out.at(-1) !== "* * *" && out.push("* * *")
    else out.push(p.map((l) => l.trim()).join(" "))
  }
  let story = out.join("\n\n")
  for (const [from, to] of book.swap || []) {
    if (!story.includes(from)) throw new Error(`${book.title}: "${from}" not found`)
    story = story.replace(from, () => to)
  }
  return `---\ntitle: ${book.title}\nauthor: ${book.author}\ndescription: ${book.description}\n---\n\n${story}\n`
}

rmSync("demo", { recursive: true, force: true })
mkdirSync("demo")
const library = []
for (const book of BOOKS) {
  const markdown = toMarkdown(await download(book.id), book)
  const fileName = `${book.title.toLowerCase().replace(/[^a-z]+/g, "-")}.md`
  writeFileSync(`demo/${fileName}`, markdown)
  library.push({ fileName, ...storyMeta(markdown, fileName) })
  console.log(fileName.padEnd(40), String(library.at(-1).wordCount).padStart(6), "words", library.at(-1).chapters.length, "chapters")
}
writeFileSync("demo/library.json", `${JSON.stringify(library, null, 2)}\n`)
