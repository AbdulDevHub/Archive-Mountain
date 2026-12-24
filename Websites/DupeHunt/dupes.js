/** Everything about finding repeats. No page code in here. */

export const SEPARATORS = {
  line: { name: "New Lines", split: /\r?\n/g, join: "\n" },
  comma: { name: "Commas", split: /,|\r?\n/g, join: ", " },
  semicolon: { name: "Semicolons", split: /;|\r?\n/g, join: "; " },
  tab: { name: "Tabs", split: /\t|\r?\n/g, join: "\t" },
  pipe: { name: "Bars |", split: /\||\r?\n/g, join: " | " },
  plus: { name: "Plus Signs", split: /\+|\r?\n/g, join: " + " },
  space: { name: "Spaces", split: /\s+/g, join: " " },
}

/** Guesses what stands between the items: new lines if there are any, else the most common mark, else spaces */
export function detect(text) {
  if (text.split("\n").filter((line) => line.trim()).length > 1) return "line"
  const marks = { comma: ",", semicolon: ";", tab: "\t", pipe: "|" }
  const [best, count] = Object.entries(marks)
    .map(([key, mark]) => [key, text.split(mark).length - 1])
    .sort((a, b) => b[1] - a[1])[0]
  if (count > 0) return best
  // Two in a row belong to a word, as in C++
  if (/[^+]\+[^+]/.test(text)) return "plus"
  return /\S\s+\S/.test(text) ? "space" : "line"
}

/** The items with their places in the text. `separator` is a key above, or any text of your own. */
export function parse(text, separator) {
  const custom = separator.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const split = SEPARATORS[separator]?.split ?? new RegExp(`${custom}|\\r?\\n`, "g")
  const items = []
  const add = (from, to) => {
    const raw = text.slice(from, to)
    const item = raw.trim()
    if (item) items.push({ text: item, start: from + raw.indexOf(item), end: from + raw.indexOf(item) + item.length })
  }
  let from = 0
  for (const match of text.matchAll(split)) {
    add(from, match.index)
    from = match.index + match[0].length
  }
  add(from, text.length)
  return items
}

/** Two items are the same when their keys are */
export function keyOf(text, { capitals = false, punctuation = false, accents = false } = {}) {
  let key = text.normalize("NFC").replace(/\s+/g, " ")
  if (!capitals) key = key.toLowerCase()
  if (!accents) key = key.normalize("NFD").replace(/\p{Mn}/gu, "").normalize("NFC")
  if (!punctuation) {
    const bare = key.replace(/[^\p{L}\p{M}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim()
    // Something like "C++" and "C" stay apart only while punctuation counts, but "!!!" needs a key too
    key = bare || key
  }
  return key
}

/**
 * Items gathered by key, in the order they first appear.
 * `same` maps a key to the key it should count as (look-alikes the person joined).
 */
export function group(items, options, same = new Map()) {
  const groups = new Map()
  for (const item of items) {
    let key = keyOf(item.text, options)
    while (same.has(key)) key = same.get(key)
    if (!groups.has(key)) groups.set(key, { key, items: [] })
    groups.get(key).items.push(item)
  }
  return [...groups.values()]
}

/** The list without repeats. keep: "first" | "last" copy, or "single" for only what was never repeated. sort: "none" | "az" | "most" */
export function clean(groups, { keep = "first", sort = "none" } = {}) {
  const kept = groups
    .filter((g) => keep !== "single" || g.items.length === 1)
    .map((g) => ({ item: g.items.at(keep === "last" ? -1 : 0), count: g.items.length }))
  if (sort === "none") kept.sort((a, b) => a.item.start - b.item.start)
  if (sort === "az") kept.sort((a, b) => a.item.text.localeCompare(b.item.text, undefined, { numeric: true, sensitivity: "base" }))
  if (sort === "most") kept.sort((a, b) => b.count - a.count || a.item.start - b.item.start)
  return kept.map((k) => k.item.text)
}

/** How many typing slips apart two words are (a swapped pair counts as one), or Infinity past `most` */
export function slips(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return Infinity
  let before = []
  let last = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1)
    }
    if (Math.min(...row) > most) return Infinity
    before = last
    last = row
  }
  return last[b.length] <= most ? last[b.length] : Infinity
}

/** One bit per letter used: a quick way to see that two words can't be close */
function letters(text) {
  let bits = 0
  for (const c of text) bits |= 1 << (c.codePointAt(0) % 32)
  return bits
}
function differing(a, b) {
  let bits = a ^ b
  let n = 0
  while (bits) {
    bits &= bits - 1
    n++
  }
  return n
}

const digits = (text) => text.replace(/\D+/g, " ").trim()

/** Null when the list is too long to check. Otherwise, pairs that are probably one thing with a typo. "Photo 1" and "Photo 2" are not: their numbers differ. */
export function lookAlikes(groups, limit = 3000) {
  if (groups.length > limit) return null
  const pairs = []
  const known = groups.map((g) => ({ g, digits: digits(g.key), letters: letters(g.key) })).sort((a, b) => a.g.key.length - b.g.key.length)
  for (let i = 0; i < known.length; i++) {
    const a = known[i]
    const length = a.g.key.length
    if (length < 4) continue
    const most = length < 8 ? 1 : 2
    for (let j = i + 1; j < known.length && known[j].g.key.length - length <= most; j++) {
      const b = known[j]
      // A slip swaps at most one letter for another, so it changes at most two bits
      if (a.digits === b.digits && differing(a.letters, b.letters) <= most * 2 && slips(a.g.key, b.g.key, most) <= most) pairs.push(a.g.items[0].start < b.g.items[0].start ? [a.g, b.g] : [b.g, a.g])
    }
  }
  return pairs.sort((x, y) => x[0].items[0].start - y[0].items[0].start)
}

/** What two lists share, and what only one of them has */
export function compare(groupsA, groupsB) {
  const inB = new Set(groupsB.map((g) => g.key))
  const inA = new Set(groupsA.map((g) => g.key))
  const text = (g) => g.items[0].text
  return {
    both: groupsA.filter((g) => inB.has(g.key)).map(text),
    onlyA: groupsA.filter((g) => !inB.has(g.key)).map(text),
    onlyB: groupsB.filter((g) => !inA.has(g.key)).map(text),
  }
}
