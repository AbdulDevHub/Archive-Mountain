import assert from "node:assert/strict"
import test from "node:test"
import { applyRule, EMPTY_RULE, findProblems, moveTo, planNames, splitName, splitPlanned } from "../src/naming.ts"

const rule = (changes) => ({ ...EMPTY_RULE, ...changes })
const item = (name, more = {}) => ({ id: name, name, savedName: name, ...more })
const all = (items) => new Set(items.map((i) => i.id))
const names = (items, r, ticked = all(items)) => [...planNames(items, ticked, rule(r)).values()]

test("splits off only the last ending", () => {
  assert.deepEqual(splitName("a.tar.gz"), ["a.tar", ".gz"])
  assert.deepEqual(splitName(".gitignore"), [".gitignore", ""])
  assert.deepEqual(splitName("notes"), ["notes", ""])
})

test("new names are numbered, except for a single file", () => {
  const files = [item("a.jpg"), item("b.PNG"), item("c")]
  assert.deepEqual(names(files, { base: "Trip" }), ["Trip (1).jpg", "Trip (2).PNG", "Trip (3)"])
  assert.deepEqual(names(files, { base: "Trip", start: 9, digits: 3, numbers: "underscore" }), ["Trip_009.jpg", "Trip_010.PNG", "Trip_011"])
  assert.deepEqual(names(files, { base: "Trip" }, new Set(["b.PNG"])), ["a.jpg", "Trip.PNG", "c"])
})

test("a name typed by hand is left alone and takes no number", () => {
  const files = [item("a.jpg"), item("b.jpg", { typed: "Cover.jpg" }), item("c.jpg")]
  assert.deepEqual(names(files, { base: "Trip" }), ["Trip (1).jpg", "Cover.jpg", "Trip (2).jpg"])
})

test("adds, replaces and changes case without touching the ending", () => {
  assert.equal(applyRule(rule({ kind: "add", before: "Food - ", after: " old" }), "soup.jpg.jpg", 0, 2), "Food - soup.jpg old.jpg")
  assert.equal(applyRule(rule({ kind: "replace", find: "IMG_", swap: "$& (x)" }), "img_1 IMG_2.jpg", 0, 1), "$& (x)1 $& (x)2.jpg")
  assert.equal(applyRule(rule({ kind: "replace", find: ".", swap: " " }), "a.b.c.txt", 0, 1), "a b c.txt")
  assert.equal(applyRule(rule({ kind: "case" }), "my été_photo-one (two).JPG", 0, 1), "My Été_Photo-One (Two).JPG")
})

test("an unfinished rule changes nothing, and characters Windows refuses are left out", () => {
  for (const kind of ["new", "add", "replace"]) assert.equal(applyRule(rule({ kind }), "a.txt", 0, 3), "a.txt")
  assert.equal(applyRule(rule({ base: "???" }), "a.txt", 0, 1), "a.txt")
  assert.equal(applyRule(rule({ base: "Q/A: what?" }), "a.txt", 0, 1), "QA what.txt")
})

test("finds clashes, empty names and refused names", () => {
  const handle = {}
  const files = [item("a.txt", { handle }), item("b.txt", { handle }), item("c.txt", { handle })]
  const problems = (list, ticked, typed) => {
    const l = list.map((i) => (i.id in typed ? { ...i, typed: typed[i.id] } : i))
    return Object.fromEntries(findProblems(l, new Set(ticked), planNames(l, new Set(ticked), EMPTY_RULE)))
  }
  assert.deepEqual(problems(files, ["a.txt"], { "a.txt": "B.TXT" }), { "a.txt": "Another file has this name" }, "an unticked file in the folder keeps its name")
  assert.deepEqual(problems(files, ["a.txt", "b.txt"], { "a.txt": "b.txt", "b.txt": "a.txt" }), {}, "swapping is fine")
  assert.deepEqual(problems(files, ["a.txt"], { "a.txt": "con.txt" }), { "a.txt": "Windows doesn't allow this name" })
  assert.deepEqual(problems(files, ["a.txt"], { "a.txt": " .txt" }), { "a.txt": "The name is empty" })
  assert.deepEqual(problems([item("a.txt"), item("b.txt")], ["a.txt"], { "a.txt": "b.txt" }), {}, "copies: unticked files aren't saved")
  assert.deepEqual(problems([item(".env", { handle })], [".env"], {}), {}, "an unchanged odd name is no problem")
})

test("a name in the folder that isn't on the list is taken too", () => {
  const files = [item("b.txt", { handle: {}, typed: "A.txt" })]
  assert.deepEqual([...findProblems(files, all(files), planNames(files, all(files), EMPTY_RULE), ["a.txt"]).keys()], ["b.txt"])
})

test("a name emptied by a rule is caught, and typing a new one keeps the ending", () => {
  const files = [item("IMG.jpg")]
  const plan = planNames(files, all(files), rule({ kind: "replace", find: "img" }))
  assert.equal(findProblems(files, all(files), plan).get("IMG.jpg"), "The name is empty")
  assert.deepEqual(splitPlanned(plan.get("IMG.jpg"), "IMG.jpg"), ["", ".jpg"])
  assert.deepEqual(splitPlanned("notes", "notes"), ["notes", ""])
})

test("moves a group as one block", () => {
  const l = [..."abcde"].map((id) => ({ id }))
  const order = (ids, at) => moveTo(l, new Set(ids), at).map((i) => i.id).join("")
  assert.equal(order(["b", "d"], 0), "bdace")
  assert.equal(order(["a"], 99), "bcdea")
  assert.equal(order(["e"], 2), "abecd")
})
