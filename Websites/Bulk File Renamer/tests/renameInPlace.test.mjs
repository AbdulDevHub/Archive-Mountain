// Run with: npm test (Node 22.18 or newer reads the TypeScript file directly)
import assert from "node:assert/strict"
import test from "node:test"
import { findBadName, findClash, findMissing, renameAll, RenameError } from "../src/renameInPlace.ts"

/** A pretend Windows folder: names ignore case, and move() overwrites silently like the real one */
function fakeFolder(names, { failOn = [], failAfterMoving = [], subfolders = [] } = {}) {
  const files = new Map(names.map((n) => [n.toLowerCase(), { name: n, content: n }]))
  let moves = 0
  const error = (name) => Object.assign(new Error(name), { name })
  return {
    list: () => Object.fromEntries([...files.values()].map((f) => [f.name, f.content])),
    get moves() { return moves },
    add: (n) => files.set(n.toLowerCase(), { name: n, content: n }),
    async getFileHandle(name) {
      if (subfolders.includes(name)) throw error("TypeMismatchError")
      const file = files.get(name.toLowerCase())
      if (!file) throw error("NotFoundError")
      return {
        async move(to) {
          moves++
          if (failOn.includes(moves)) throw error("NotAllowedError")
          files.delete(name.toLowerCase())
          files.set(to.toLowerCase(), { name: to, content: file.content })
          if (failAfterMoving.includes(moves)) throw error("AbortError")
        },
      }
    },
  }
}
const pairs = (o) => Object.entries(o).map(([from, to]) => ({ from, to }))

test("renames straight to free names", async () => {
  const f = fakeFolder(["a.txt", "b.txt"])
  await renameAll(f, pairs({ "a.txt": "1.txt", "b.txt": "2.txt" }))
  assert.deepEqual(f.list(), { "1.txt": "a.txt", "2.txt": "b.txt" })
  assert.equal(f.moves, 2)
})

test("chains, swaps, longer cycles and case changes keep every file", async () => {
  const f = fakeFolder(["1", "2", "3", "x", "y", "p", "q", "r", "photo.JPG"])
  await renameAll(f, pairs({ 1: "2", 2: "3", 3: "4", x: "y", y: "x", p: "q", q: "r", r: "p", "photo.JPG": "Photo.jpg" }))
  assert.deepEqual(f.list(), { 2: "1", 3: "2", 4: "3", y: "x", x: "y", q: "p", r: "q", p: "r", "Photo.jpg": "photo.JPG" })
})

test("never overwrites a file that appeared after the folder was opened", async () => {
  const f = fakeFolder(["a", "b"])
  f.add("2")
  await assert.rejects(renameAll(f, pairs({ a: "1", b: "2" })), (e) => e instanceof RenameError && e.stranded.length === 0 && /"2" already exists/.test(e.message))
  assert.deepEqual(f.list(), { a: "a", b: "b", 2: "2" })
})

test("stops when a subfolder has the new name", async () => {
  const f = fakeFolder(["a"], { subfolders: ["b"] })
  await assert.rejects(renameAll(f, pairs({ a: "b" })), RenameError)
  assert.deepEqual(f.list(), { a: "a" })
})

test("a failure at any step puts everything back", async () => {
  const plan = { 1: "2", 2: "1", a: "b", c: "d", "e.JPG": "E.jpg" }
  for (let n = 1; n <= 7; n++) {
    const f = fakeFolder(Object.keys(plan), { failOn: [n] })
    const before = f.list()
    await assert.rejects(renameAll(f, pairs(plan)), (e) => e.stranded.length === 0)
    assert.deepEqual(f.list(), before, `failing at move ${n}`)
  }
})

test("when undoing fails too, nothing is lost and the report is right", async () => {
  const plan = { 1: "2", 2: "1", a: "b", c: "d", "e.JPG": "E.jpg" }
  for (let n = 1; n <= 7; n++) for (let m = n + 1; m <= n + 7; m++) {
    const f = fakeFolder(Object.keys(plan), { failOn: [n, m] })
    let stranded
    await assert.rejects(renameAll(f, pairs(plan)), (e) => ((stranded = e.stranded), true))
    const wrong = Object.entries(f.list()).filter(([now, was]) => now !== was).map(([now, was]) => ({ was, now }))
    const order = (l) => l.map((s) => `${s.was}<${s.now}`).sort()
    assert.equal(Object.keys(f.list()).length, 6 - 1, `files kept, ${n}/${m}`)
    assert.deepEqual(order(stranded), order(wrong), `report, ${n}/${m}`)
  }
})

test("an error after the file has moved counts as moved", async () => {
  const f = fakeFolder(["a", "b"], { failAfterMoving: [1] })
  await renameAll(f, pairs({ a: "1", b: "2" }))
  assert.deepEqual(f.list(), { 1: "a", 2: "b" })
})

test("a file deleted since doesn't stop the others from getting their names back", async () => {
  const f = fakeFolder(["1", "3"])
  const { here, gone } = await findMissing(f, pairs({ 1: "a", 2: "b", 3: "c" }))
  assert.deepEqual(gone, [{ from: "2", to: "b" }])
  await renameAll(f, here)
  assert.deepEqual(f.list(), { a: "1", c: "3" })
})

test("finds clashes and names Windows refuses", () => {
  assert.equal(findClash(["a.txt", "A.TXT"]), "A.TXT")
  assert.equal(findClash(["b.txt"], ["B.txt"]), "b.txt")
  assert.equal(findClash(["a", "b"], ["c"]), null)
  for (const bad of [".jpg", "CON.txt", "nul", "a.", "a ", " a", "a~", "a?.txt", "x.lnk", "a\u0001"]) assert.equal(findBadName(["ok.txt", bad]), bad)
  assert.equal(findBadName(["Photo (1).jpg", "console.txt", "ünï.png"]), null)
})
