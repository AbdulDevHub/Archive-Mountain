/**
 * Reads the original Twine game ("The Interview.html") and writes its story as data to story.js.
 * line-times.json says when each line is spoken in its recording: [start, end] in seconds, or null if it isn't.
 * Run after changing the Twine file:  node tools/make-story.mjs
 */
import { readFileSync, writeFileSync } from "node:fs"

const root = new URL("../", import.meta.url)
const times = JSON.parse(readFileSync(new URL("tools/line-times.json", root), "utf8"))
const html = readFileSync(new URL("The Interview.html", root), "utf8")
const decode = (t) => t.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&")

/** Spelling slips in the original, put right in the new version */
const FIXES = [
  ["That's impress,", "That's impressive,"],
  ["Do you think your capable", "Do you think you're capable"],
  ["the comapany", "the company"],
  ["bussiness", "business"],
  ["Hardwork does", "Hard work does"],
  ["Good bye then", "Goodbye then"],
  ["3.97 gpa", "3.97 GPA"],
  ["Rodriguez & Mr. Thompson both", "Rodriguez and Mr. Thompson both"],
]
const tidy = (text) => FIXES.reduce((t, [from, to]) => t.replaceAll(from, to), text).replaceAll("’", "'").replaceAll("*", "").trim()

const LEVELS = { WhiteFemale: 1, WhiteMale: 2, BlackMale: 3 }

function parse(name, source) {
  const passage = {}
  const image = source.match(/Images\/([^"]+)\.png/)?.[1] ?? ""
  const mood = image.match(/Positive|Neutral|Negative/)?.[0]
  const level = Number(image.match(/Level (\d)/)?.[1]) || LEVELS[source.match(/\$(\w+)WalkOut to true/)?.[1]]
  if (level) passage.level = level
  if (mood) passage.mood = mood.toLowerCase()
  const question = name.match(/^Question (\d)/)
  if (question) passage.question = Number(question[1])
  if (/^Walk Out/.test(name)) passage.walkOut = true

  // "+(85*3)" is a weight for the candidate times a mark from 1 to 3 for the answer just given
  const points = source.match(/Points to it \+\((\d+)(?:\*(\d))?\)/)
  if (points) passage.mark = Number(points[2] ?? 1)
  const final = source.match(/FinalInterviewAtmosphere to (\d+)/)
  if (final) passage.finalAtmosphere = Number(final[1])
  const voice = source.match(/<audio src="([^"]+)"/)
  if (voice) passage.voice = voice[1].replace("Scene Recordings/", "Voices/") // cleaned by clean-voices.py

  passage.lines = []
  passage.choices = []
  for (const raw of source.split("\n")) {
    const line = raw.trim()
    if (!line || /^(<|\(set:)/.test(line) || line.includes("[Options:]")) continue
    const link = line.match(/\[\[(.+)\|(.+)\]\]/)
    if (link) {
      passage.choices.push({ text: tidy(link[1]), to: link[2].trim() })
      continue
    }
    const speech = line.match(/^\(text-colour:\w+\)\[(.+?):\s*\]\s*(.+)$/)
    if (speech) passage.lines.push({ who: speech[1].replace("Mr.R", "Mr. R").replace("Mr R", "Mr. R"), text: tidy(speech[2]) })
    else passage.lines.push({ text: tidy(line) })
  }
  // Lines nobody recorded come a moment after the one before, for as long as they take to read
  let end = 0
  passage.lines.forEach((line, i) => {
    const [from, to] = times[voice[1]][i] ?? [end + 0.8, end + 0.8 + line.text.length * 0.055]
    line.from = from
    line.to = end = to
  })
  return passage
}

const story = {}
for (const [, name, body] of html.matchAll(/<tw-passagedata [^>]*?name="([^"]*)"[^>]*>([\s\S]*?)<\/tw-passagedata>/g)) {
  if (["Reveal", "Start Screen", "Thanks For Playing"].includes(name)) continue // drawn by game.js
  story[decode(name)] = parse(decode(name), decode(body))
}

writeFileSync(
  new URL("story.js", root),
  `// Made by tools/make-story.mjs from the original Twine game. Don't edit by hand.\nexport const STORY = ${JSON.stringify(story, null, 1)}\n`,
)
console.log(`${Object.keys(story).length} passages`)
