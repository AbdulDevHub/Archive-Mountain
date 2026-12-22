/**
 * The dice, the grid, and finding words on it. No page code in here.
 *
 * A board is a string of 16 or 25 capital letters, left to right and top to bottom.
 */

/** The same dice as the Java version: six faces each */
export const DICE = {
  4: ["AAEEGN", "ABBJOO", "ACHOPS", "AFFKPS", "AOOTTW", "CIMOTU", "DEILRX", "DELRVY", "DISTTY", "EEGHNW", "EEINSU", "EHRTVW", "EIOSST", "ELRTTY", "HIMNQU", "HLNNRZ"],
  5: ["AAAFRS", "AAEEEE", "AAFIRS", "ADENNN", "AEEEEM", "AEEGMU", "AEGMNN", "AFIRSY", "BJKQXZ", "CCNSTW", "CEIILT", "CEILPT", "CEIPST", "DDLNOR", "DDHNOT", "DHHLOR", "DHLNOR", "EIIITT", "EMOTTT", "ENSSSU", "FIPRSY", "GORRVW", "HIPRRY", "NOOTUW", "OOOTTU"],
}

export const MIN_LENGTH = 4
/** 1 point for 4 letters, 2 for 5, and so on */
export const pointsFor = (word) => word.length - MIN_LENGTH + 1

/** A Q face reads "Qu", since hardly any word uses a Q alone */
export const spell = (letter) => (letter === "Q" ? "QU" : letter)
export const spellPath = (letters, path) => path.map((i) => spell(letters[i])).join("")

/** Shakes the tray: every die lands somewhere, on one of its faces. Returns [{ die, face }] */
export function shake(size, random = Math.random) {
  const dice = [...DICE[size]]
  for (let i = dice.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[dice[i], dice[j]] = [dice[j], dice[i]]
  }
  return dice.map((die) => ({ die, face: Math.floor(random() * 6) }))
}
export const lettersOf = (roll) => roll.map(({ die, face }) => die[face]).join("")

/** For each tile, the tiles touching it: sideways, up and down, and diagonally */
export function neighbours(size) {
  return Array.from({ length: size * size }, (_, at) => {
    const [row, column] = [Math.floor(at / size), at % size]
    const list = []
    for (let r = Math.max(0, row - 1); r <= Math.min(size - 1, row + 1); r++)
      for (let c = Math.max(0, column - 1); c <= Math.min(size - 1, column + 1); c++) if (r !== row || c !== column) list.push(r * size + c)
    return list
  })
}

/**
 * The tiles that spell a word, or null if the board can't. With `unfinished`, a word may stop
 * halfway through a "Qu" tile, so that typing "Q" already lights it up.
 */
export function findPath(letters, word, { unfinished = false } = {}) {
  const near = neighbours(Math.sqrt(letters.length))
  const walk = (at, rest, path) => {
    const tile = spell(letters[at])
    if (rest.length <= tile.length) return rest === tile || (unfinished && tile.startsWith(rest)) ? [...path, at] : null
    if (!rest.startsWith(tile)) return null
    for (const next of near[at]) {
      if (next === at || path.includes(next)) continue
      const found = walk(next, rest.slice(tile.length), [...path, at])
      if (found) return found
    }
    return null
  }
  if (!word) return null
  for (let at = 0; at < letters.length; at++) {
    const found = walk(at, word, [])
    if (found) return found
  }
  return null
}

/**
 * Every word on the board, as a Map from the word to its tiles.
 *
 * `words` is sorted, so the words that begin with what has been spelled so far always sit next to
 * each other. Each step narrows that stretch, and a path is dropped as soon as it is empty.
 */
export function solve(letters, words) {
  const near = neighbours(Math.sqrt(letters.length))
  const found = new Map()

  const firstAtLeast = (low, high, depth, code) => {
    while (low < high) {
      const middle = (low + high) >> 1
      if ((words[middle].charCodeAt(depth) || 0) < code) low = middle + 1
      else high = middle
    }
    return low
  }
  const visit = (at, low, high, depth, path) => {
    for (const letter of spell(letters[at])) {
      const code = letter.charCodeAt(0)
      low = firstAtLeast(low, high, depth, code)
      high = firstAtLeast(low, high, depth, code + 1)
      if (low === high) return
      depth++
    }
    path = [...path, at]
    if (words[low].length === depth && depth >= MIN_LENGTH && !found.has(words[low])) found.set(words[low], path)
    for (const next of near[at]) if (!path.includes(next)) visit(next, low, high, depth, path)
  }
  for (let at = 0; at < letters.length; at++) visit(at, 0, words.length, 0, [])
  return found
}
