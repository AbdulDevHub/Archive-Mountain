// Run with: node --test  (from this folder)
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import test from "node:test"
import { onTable, PLACES, project, startPlace } from "../camera.js"
import { CANDIDATES, FIRST, marksNeeded, QUESTIONS, resultFor, REVEAL } from "../rules.js"
import { STORY } from "../story.js"

const root = new URL("../", import.meta.url)
const twine = readFileSync(new URL("The Interview.html", root), "utf8")

test("every choice leads somewhere and every recording exists", () => {
  for (const [name, { choices, voice }] of Object.entries(STORY)) {
    assert.ok(choices.length, name)
    for (const { to, text } of choices) {
      assert.ok(STORY[to] || to === REVEAL, `${name} -> ${to}`)
      assert.ok(text)
    }
    assert.ok(existsSync(new URL(encodeURI(voice), root)), voice)
  }
})

test("every line waits for the one before it", () => {
  for (const [name, { lines }] of Object.entries(STORY)) {
    let end = 0
    for (const { from, to, text } of lines) {
      assert.ok(from >= end && to > from, `${name}: ${text}`)
      end = to
    }
  }
})

test("sitting shows the room as it is drawn, and standing shows more of the table", () => {
  const seat = project(205, PLACES.seat)
  assert.ok(seat.scale === 1 && Math.abs(seat.x) + Math.abs(seat.y) < 1e-9)
  const depthOfTable = (cam) => (onTable(800, 900, cam)[1] - onTable(800, 690, cam)[1]) / project(140, cam).scale
  assert.ok(depthOfTable({ ...PLACES.seat, up: 42 }) > depthOfTable(PLACES.seat) * 1.5)
})

test("the door is in the picture on the start screen, whatever its shape", () => {
  for (const [w, h, isWide] of [[1280, 800, true], [1920, 1000, true], [1024, 768, true], [390, 300, false]]) {
    const { back, side } = startPlace(w, h, isWide)
    const at = (cm) => 800 + (1068 * (cm - side)) / (back - 440)
    const half = Math.min(1100, (400 * w) / h)
    assert.ok(at(-25) > 800 - half && at(93) < 800 + half, `${w} x ${h}`)
  }
})

test("no Twine code is left in the words", () => {
  for (const { lines, choices } of Object.values(STORY)) for (const { text } of [...lines, ...choices]) assert.doesNotMatch(text, /[[\]$*<>|]|text-colour|\(set/)
})

test("every path asks four questions of each candidate and ends at the reveal", () => {
  let endings = 0
  const seen = new Set()
  const walk = (name, asked) => {
    if (name === REVEAL) {
      endings++
      assert.equal(asked, 3 * QUESTIONS)
      return
    }
    const p = STORY[name]
    const now = asked + (p.question ? 1 : 0)
    const key = `${name}:${now}`
    if (seen.has(key)) return
    seen.add(key)
    // Leaving early skips the rest of that candidate's questions
    for (const { to } of p.choices) walk(to, STORY[to]?.walkOut ? p.level * QUESTIONS : now)
  }
  walk(FIRST, 0)
  assert.ok(endings > 0)
  assert.equal(new Set([...seen].map((k) => k.split(":")[0])).size, Object.keys(STORY).length, "every passage can be reached")
})

test("weights and bars match the Twine file", () => {
  for (const [key, { weight, bar }] of [["WhiteFemale", CANDIDATES[0]], ["WhiteMale", CANDIDATES[1]], ["BlackMale", CANDIDATES[2]]]) {
    assert.ok(twine.includes(`$${key}Points to it +(${weight}*3)`))
    assert.ok(twine.includes(`$${key}Points &gt; ${bar}`))
  }
})

test("scores", () => {
  const best = { marks: [3, 3, 3, 3], atmosphere: 100, walkedOut: false }
  assert.deepEqual(CANDIDATES.map((c) => resultFor(c, best).points), [1020, 1200, 900])
  assert.deepEqual(CANDIDATES.map(marksNeeded), [8, 7, 9])
  for (const c of CANDIDATES) {
    const with_ = (n) => resultFor(c, { ...best, marks: [n] }).verdict
    assert.equal(with_(marksNeeded(c)), "Hired")
    assert.equal(with_(marksNeeded(c) - 1), "Rejected")
  }
  assert.equal(resultFor(CANDIDATES[0], { ...best, walkedOut: true }).points, 0)
})
