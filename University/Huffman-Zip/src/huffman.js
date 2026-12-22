/**
 * Huffman coding and the .huf file format (see FORMAT.md). No page code in here.
 * huffman.py does the same in Python, and both write identical files.
 */

const MAGIC = [0x48, 0x55, 0x46, 0x31] // HUF1
const STORED = 0
const PACKED = 1

export class BadFile extends Error {}

export function countBytes(data) {
  const counts = new Array(256).fill(0)
  for (let i = 0; i < data.length; i++) counts[data[i]]++
  return counts
}

/**
 * How many bits each byte value gets, 0 for values that don't occur.
 *
 * The two rarest groups are joined again and again until one is left. Every join puts its members one
 * step deeper in the tree, which is one more bit. Ties go to the older group, as in huffman.py.
 */
export function codeLengths(counts) {
  const lengths = new Array(256).fill(0)
  let groups = counts.flatMap((count, value) => (count ? [{ count, age: value, members: [value] }] : []))
  if (groups.length === 1) lengths[groups[0].members[0]] = 1
  const rarest = () => {
    let best = 0
    for (let i = 1; i < groups.length; i++) if (groups[i].count < groups[best].count || (groups[i].count === groups[best].count && groups[i].age < groups[best].age)) best = i
    return groups.splice(best, 1)[0]
  }
  for (let age = 256; groups.length > 1; age++) {
    const [a, b] = [rarest(), rarest()]
    const members = [...a.members, ...b.members]
    for (const value of members) lengths[value]++
    groups.push({ count: a.count + b.count, age, members })
  }
  return lengths
}

/** Canonical codes, shortest first: [{ value, length, code, bits }]. Codes stay exact up to 53 bits */
export function codesFrom(lengths) {
  const list = lengths.flatMap((length, value) => (length ? [{ value, length }] : []))
  list.sort((a, b) => a.length - b.length || a.value - b.value)
  let code = 0
  let previous = 0
  for (const entry of list) {
    code *= 2 ** (entry.length - previous)
    entry.code = code++
    entry.bits = entry.code.toString(2).padStart(entry.length, "0")
    previous = entry.length
  }
  return list
}

export const packedBits = (counts, lengths) => counts.reduce((sum, count, value) => sum + count * lengths[value], 0)

function pack(data, lengths, size) {
  const out = new Uint8Array(size)
  const codes = new Array(256).fill(0)
  for (const { value, code } of codesFrom(lengths)) codes[value] = code
  let at = 0
  let held = 0 // bits waiting for a full byte, never more than 7 between symbols
  let bits = 0
  const put = (code, length) => {
    held = (held << length) | code
    bits += length
    while (bits >= 8) {
      bits -= 8
      out[at++] = held >>> bits
    }
    held &= (1 << bits) - 1
  }
  for (let i = 0; i < data.length; i++) {
    const length = lengths[data[i]]
    const code = codes[data[i]]
    if (length <= 24) put(code, length)
    else {
      // Bit operations stop at 32 bits, so a very long code goes in pieces
      for (let left = length; left > 0; left -= 24) {
        const piece = Math.min(24, left)
        put(Math.floor(code / 2 ** (left - piece)) % 2 ** piece, piece)
      }
    }
  }
  if (bits) out[at] = held << (8 - bits)
  return out
}

/** The tree as flat lists: next[place * 2 + bit] is a place, or -1 - value at a leaf */
function treeFrom(lengths) {
  const next = [0, 0]
  for (const { value, bits } of codesFrom(lengths)) {
    let place = 0
    for (let i = 0; i < bits.length; i++) {
      const slot = place * 2 + Number(bits[i])
      if (i === bits.length - 1) next[slot] = -1 - value
      else {
        if (!next[slot]) next[slot] = next.push(0, 0) / 2 - 1
        place = next[slot]
      }
    }
  }
  return next
}

function unpack(packed, lengths, size) {
  const next = Int32Array.from(treeFrom(lengths))
  const out = new Uint8Array(size)
  let at = 0
  let place = 0
  for (let i = 0; i < packed.length && at < size; i++) {
    for (let bit = 7; bit >= 0 && at < size; bit--) {
      place = next[place * 2 + ((packed[i] >> bit) & 1)]
      if (place < 0) {
        out[at++] = -1 - place
        place = 0
      }
    }
  }
  if (at < size) throw new BadFile("The file is cut short")
  return out
}

let crcTable
export function crc32(data) {
  crcTable ??= Uint32Array.from({ length: 256 }, (_, n) => {
    for (let i = 0; i < 8; i++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1
    return n
  })
  let crc = -1
  for (let i = 0; i < data.length; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ data[i]) & 255]
  return ~crc >>> 0
}

function nameBytes(name) {
  const bytes = new TextEncoder().encode(name)
  let end = Math.min(bytes.length, 255)
  if (end < bytes.length) while (end && (bytes[end] & 0xc0) === 0x80) end-- // don't cut a letter in half
  return bytes.subarray(0, end)
}

export function compress(data, name = "") {
  const counts = countBytes(data)
  const lengths = codeLengths(counts)
  const values = codesFrom(lengths).map((c) => c.value).sort((a, b) => a - b)
  const size = Math.ceil(packedBits(counts, lengths) / 8)
  const small = data.length > 0 && 32 + values.length + size < data.length
  const label = nameBytes(name)

  const file = new Uint8Array(18 + label.length + (small ? 32 + values.length + size : data.length))
  const view = new DataView(file.buffer)
  file.set(MAGIC)
  file[4] = small ? PACKED : STORED
  view.setBigUint64(5, BigInt(data.length), true)
  view.setUint32(13, crc32(data), true)
  file[17] = label.length
  file.set(label, 18)
  let at = 18 + label.length
  if (small) {
    for (const value of values) file[at + (value >> 3)] |= 1 << (value & 7)
    at += 32
    for (const value of values) file[at++] = lengths[value]
    file.set(pack(data, lengths, size), at)
  } else file.set(data, at)
  return { file, counts, lengths, packed: small }
}

export const isHuf = (data) => MAGIC.every((byte, i) => data[i] === byte)

/** Restores a .huf file: { name, data, counts, lengths, packed }. Throws BadFile if anything doesn't add up */
export function decompress(file) {
  if (!isHuf(file)) throw new BadFile("This isn't a .huf file")
  if (file.length < 18 || file.length < 18 + file[17]) throw new BadFile("The file is cut short")
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength)
  const size = Number(view.getBigUint64(5, true))
  let at = 18 + file[17]
  const name = new TextDecoder().decode(file.subarray(18, at))
  let data
  if (file[4] === STORED) data = file.slice(at)
  else if (file[4] === PACKED) {
    const lengths = new Array(256).fill(0)
    const present = file.subarray(at, at + 32)
    at += 32
    for (let value = 0; value < 256; value++) {
      if (!((present[value >> 3] >> (value & 7)) & 1)) continue
      lengths[value] = file[at++]
      if (!lengths[value]) throw new BadFile("The file is damaged")
    }
    const used = lengths.filter(Boolean)
    // The codes must fill the tree exactly: 1/2 per 1-bit code, 1/4 per 2-bit code, and so on
    const full = used.reduce((sum, length) => sum + 2 ** -length, 0) === 1
    if (Math.max(...used, 0) > 52 || !(full || (used.length === 1 && used[0] === 1))) throw new BadFile("The file is damaged")
    if (size > 8 * (file.length - at)) throw new BadFile("The file is cut short")
    data = unpack(file.subarray(at), lengths, size)
  } else throw new BadFile("The file was made by a newer version")
  if (data.length !== size || crc32(data) !== view.getUint32(13, true)) throw new BadFile("The file is damaged")
  const counts = countBytes(data)
  return { name, data, counts, lengths: codeLengths(counts), packed: file[4] === PACKED }
}
