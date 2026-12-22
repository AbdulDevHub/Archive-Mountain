import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { crc32 as zlibCrc } from "node:zlib"
import { BadFile, codeLengths, codesFrom, compress, countBytes, crc32, decompress, packedBits } from "../src/huffman.js"

const read = (name) => new Uint8Array(readFileSync(new URL(name, import.meta.url)))
const bytes = (text) => new TextEncoder().encode(text)
const sample = read("sample.txt")

function* samples() {
  yield ["empty", new Uint8Array()]
  yield ["one byte", bytes("a")]
  yield ["one value", bytes("a".repeat(1000))]
  yield ["text", sample]
  yield ["every value", Uint8Array.from({ length: 5120 }, (_, i) => i)]
  yield ["noise", Uint8Array.from({ length: 5000 }, () => Math.random() * 256)]
  // Counts that grow like Fibonacci numbers give the deepest tree
  const deep = []
  for (let [a, b, i] = [1, 1, 0]; i < 28; [a, b, i] = [b, a + b, i + 1]) deep.push(new Uint8Array(a).fill(i))
  yield ["deep tree", new Uint8Array(Buffer.concat(deep))]
}

test("every file comes back exactly as it was", () => {
  for (const [name, data] of samples()) {
    const back = decompress(compress(data, "naïve.txt").file)
    assert.equal(back.name, "naïve.txt", name)
    assert.ok(Buffer.from(back.data).equals(Buffer.from(data)), name)
  }
})

test("codes longer than 24 bits still work", () => {
  const deep = [...samples()].find(([name]) => name === "deep tree")[1]
  assert.equal(Math.max(...codeLengths(countBytes(deep))), 27)
})

test("the page writes the same file as huffman.py", () => {
  assert.deepEqual(compress(sample, "sample.txt").file, read("sample.txt.huf"))
})

test("common values get short codes, and no code starts another", () => {
  const counts = new Array(256).fill(0)
  ;[45, 13, 12, 16, 9, 5].forEach((n, i) => (counts[97 + i] = n))
  const lengths = codeLengths(counts)
  assert.deepEqual(lengths.slice(97, 103), [1, 3, 3, 3, 4, 4])
  assert.equal(packedBits(counts, lengths), 224)
  const codes = codesFrom(codeLengths(countBytes(sample))).map((c) => c.bits).sort()
  codes.slice(1).forEach((code, i) => assert.ok(!code.startsWith(codes[i])))
})

test("damaged and cut files are refused", () => {
  const { file } = compress(sample, "sample.txt")
  for (let at = 0; at < file.length - 1; at += at < 80 ? 1 : 97) {
    if (at >= 17 && at < 28) continue // the name isn't covered by the checksum
    const broken = file.slice()
    broken[at] ^= 4
    assert.throws(() => decompress(broken), BadFile, `byte ${at}`)
  }
  for (let end = 0; end < file.length; end += 13) assert.throws(() => decompress(file.slice(0, end)), BadFile)
})

test("the checksum matches zlib's", () => {
  assert.equal(crc32(sample), zlibCrc(sample))
})

test("a long name is cut between letters", () => {
  const { name } = decompress(compress(bytes("hi"), "é".repeat(200)).file)
  assert.equal(name, "é".repeat(127))
})
