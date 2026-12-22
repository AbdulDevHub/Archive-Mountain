import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { DICE, findPath, lettersOf, neighbours, pointsFor, shake, solve, spellPath } from "../src/board.js"
import { readWords, Round } from "../src/round.js"

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8")
const words = readWords(read("words.txt"))
/** A repeatable stand-in for Math.random */
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

test("the dice are the ones in the Java version", () => {
  const java = read("java/boggle/BoggleGame.java")
  for (const [name, size] of [["dice_small_grid", 4], ["dice_big_grid", 5]]) {
    const list = java.slice(java.indexOf(name)).split(";")[0].match(/[A-Z]{6}/g)
    assert.deepEqual(DICE[size], list)
    assert.equal(list.length, size * size)
  }
})

test("a shake uses every die once and any of its faces", () => {
  const roll = shake(5, seeded(7))
  assert.deepEqual(roll.map((r) => r.die).sort(), [...DICE[5]].sort())
  const seen = new Set(Array.from({ length: 300 }, (_, i) => shake(4, seeded(i + 1)).map((r) => r.face)).flat())
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3, 4, 5])
})

test("tiles touch up to eight others", () => {
  assert.deepEqual(neighbours(4)[0], [1, 4, 5])
  assert.deepEqual(neighbours(4)[5], [0, 1, 2, 4, 6, 8, 9, 10])
})

test("a word follows touching tiles and never uses one twice", () => {
  const board = "SOGMBTGLURDEGITC"
  assert.deepEqual(findPath(board, "BOGGLE"), [4, 1, 2, 6, 7, 11])
  assert.equal(findPath(board, "GIG"), null)
  assert.equal(findPath(board, "SMOG"), null)
})

test("a Q tile reads as QU", () => {
  const board = "QITEAAAAAAAAAAAA"
  assert.deepEqual(findPath(board, "QUITE"), [0, 1, 2, 3])
  assert.equal(findPath(board, "Q"), null)
  assert.deepEqual(findPath(board, "Q", { unfinished: true }), [0])
  assert.equal(spellPath(board, [0, 1, 2]), "QUIT")
  assert.ok(solve(board, words.common).has("QUITE"))
})

test("the solver finds exactly the words that a word-by-word search finds", () => {
  for (const [size, seed] of [[4, 11], [4, 12], [5, 13]]) {
    const letters = lettersOf(shake(size, seeded(seed)))
    const found = solve(letters, words.common)
    const slow = words.common.filter((word) => findPath(letters, word))
    assert.deepEqual([...found.keys()].sort(), slow)
    for (const [word, path] of found) {
      assert.equal(spellPath(letters, path), word)
      assert.equal(new Set(path).size, path.length)
      for (let i = 1; i < path.length; i++) assert.ok(neighbours(size)[path[i - 1]].includes(path[i]))
    }
  }
})

test("the board saved by the Java version gives the words it recorded", () => {
  // java/scoreSave.txt: THEFT was the player's, the rest the computer's. Names (DELHI) no longer count.
  const found = solve("NHETETFTIHDRLETB", words.common)
  for (const word of "THEFT FETE DELI TIED TILED LIEN LITHE TILE HEFT THEN ELITE LIED".split(" ")) assert.ok(found.has(word), word)
  assert.equal(found.size, 12)
})

test("points grow with length", () => {
  assert.deepEqual(["TILE", "TILED", "ELICIT"].map(pointsFor), [1, 2, 3])
})

test("one player: what counts and what doesn't", () => {
  const round = new Round({ letters: "NHETETFTIHDRLETB", limit: 180 }, words)
  assert.equal(round.submit("THEFT"), "found")
  assert.equal(round.submit("THEFT"), "taken")
  assert.equal(round.submit("THE"), "short")
  assert.equal(round.submit("TROUT"), "off-board")
  assert.equal(round.submit("THEF"), "unknown")
  assert.equal(round.scoreOf(0), 2)
  assert.equal(round.left, 180)
  assert.equal(round.missed.length, 11)
  round.pass()
  assert.ok(round.over)
  assert.equal(round.submit("TILE"), "over")
})

test("several players: turns, a fresh clock, passing and ties", () => {
  const round = new Round({ letters: "NHETETFTIHDRLETB", players: 2, limit: 30 }, words)
  round.left = 4
  round.submit("TILE")
  assert.deepEqual([round.turn, round.left], [1, 30])
  assert.equal(round.submit("TILE"), "taken")
  assert.equal(round.turn, 1)
  round.submit("LIED")
  assert.deepEqual(round.winners, [0, 1])
  round.pass()
  round.submit("TILED")
  assert.equal(round.over, false)
  assert.deepEqual(round.winners, [1])
  round.pass()
  round.pass()
  assert.ok(round.over)
})

test("a saved round carries on where it stopped", () => {
  const round = new Round({ letters: "NHETETFTIHDRLETB", players: 2, limit: 30 }, words)
  round.submit("TILE")
  round.left = 12
  const again = new Round(JSON.parse(JSON.stringify(round)), words)
  assert.deepEqual(again.toJSON(), round.toJSON())
  assert.equal(again.submit("TILE"), "taken")
})

test("offensive words stay out of both lists, and ordinary neighbours stay in", () => {
  const rot13 = (text) => text.replace(/[A-Z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 52) % 26) + 65))
  for (const word of rot13("TBYYVJBT TBYYVJBTF CBBSGNU ERQFXVA ERQFXVAF FCNM FCNMMRF QVYQBR").split(" ")) assert.ok(!words.all.has(word), word)
  for (const word of ["SPICE", "SQUAWK", "JEWEL", "TITAN"]) assert.ok(words.all.has(word), word)
})
