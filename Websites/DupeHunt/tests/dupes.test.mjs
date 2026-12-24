// Run with: node --test  (from this folder)
import assert from "node:assert/strict"
import test from "node:test"
import { clean, compare, detect, group, lookAlikes, parse, slips } from "../dupes.js"

const texts = (text, sep = detect(text)) => parse(text, sep).map((i) => i.text)
const groups = (text, options, same) => group(parse(text, detect(text)), options, same)
const repeats = (text, options) => groups(text, options).filter((g) => g.items.length > 1).map((g) => g.items.map((i) => i.text))

test("guesses the separator", () => {
  assert.equal(detect("a, b\nc, d"), "line")
  assert.equal(detect("a, b, c; d"), "comma")
  assert.equal(detect("a | b | c"), "pipe")
  assert.equal(detect("red green red"), "space")
  assert.equal(detect("Java, C++"), "comma")
  assert.equal(detect("C++ Java C++"), "space")
  assert.equal(detect("tea + milk+sugar"), "plus")
  assert.equal(detect("one"), "line")
  assert.equal(detect(""), "line")
})

test("splits, trims, skips gaps and knows where each item is", () => {
  const text = "  apple ,, pear,\n apple "
  assert.deepEqual(texts(text, "comma"), ["apple", "pear", "apple"])
  for (const item of parse(text, "comma")) assert.equal(text.slice(item.start, item.end), item.text)
  assert.deepEqual(texts("a.*b.*c", ".*"), ["a", "b", "c"], "your own separator is plain text")
  assert.deepEqual(texts("a\r\nb\r\n"), ["a", "b"])
})

test("ignores capitals, accents and punctuation unless told otherwise", () => {
  assert.deepEqual(repeats("Café\ncafe\nCAFE!\ntea"), [["Café", "cafe", "CAFE!"]])
  assert.deepEqual(repeats("Tea\ntea", { capitals: true }), [])
  assert.deepEqual(repeats("Café\ncafe", { accents: true }), [])
  assert.deepEqual(repeats("tea\ntea!", { punctuation: true }), [])
  assert.deepEqual(repeats("!!!\n???\n!!!"), [["!!!", "!!!"]])
  assert.deepEqual(repeats("قلم\nكتاب\nقلم"), [["قلم", "قلم"]])
})

test("cleans the list", () => {
  const g = groups("b\na\nB\nc\na\nb")
  assert.deepEqual(clean(g), ["b", "a", "c"])
  assert.deepEqual(clean(g, { keep: "last" }), ["c", "a", "b"])
  assert.deepEqual(clean(g, { keep: "single" }), ["c"])
  assert.deepEqual(clean(g, { sort: "az" }), ["a", "b", "c"])
  assert.deepEqual(clean(g, { sort: "most" }), ["b", "a", "c"])
})

test("spots typos but not numbered names or short words", () => {
  const pairs = (text) => lookAlikes(groups(text)).map((p) => p.map((g) => g.items[0].text))
  assert.deepEqual(pairs("Jonathan\nJohnathan\nMaria\nMaira\ncat\ncar\nPhoto 1\nPhoto 2"), [["Jonathan", "Johnathan"], ["Maria", "Maira"]])
  assert.equal(slips("maria", "maira", 2), 1)
  assert.equal(slips("kitten", "sitting", 3), 3)
  assert.equal(slips("kitten", "sitting", 2), Infinity)
})

test("long lists are checked quickly, and too long ones say so", () => {
  const word = (n) => Array.from({ length: 10 }, (_, i) => String.fromCharCode(97 + ((n * 7919 * (i + 3) + i * n) % 26))).join("")
  const list = [...new Set(Array.from({ length: 1500 }, (_, i) => word(i + 1)))]
  const start = performance.now()
  assert.ok(Array.isArray(lookAlikes(groups([...list, "watermelon", "watermelom"].join("\n")))))
  assert.ok(performance.now() - start < 1500)
  assert.equal(lookAlikes(groups("a\nb\nc"), 2), null)
})

test("joined look-alikes count as one", () => {
  assert.equal(groups("Maria\nMaira\nMaria", {}, new Map([["maira", "maria"]]))[0].items.length, 3)
})

test("compares two lists", () => {
  assert.deepEqual(compare(groups("a\nb\nB"), groups("c\nb")), { both: ["b"], onlyA: ["a"], onlyB: ["c"] })
})
