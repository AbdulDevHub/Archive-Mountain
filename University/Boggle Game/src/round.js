import { findPath, MIN_LENGTH, pointsFor, solve } from "./board.js"

/** Reads words.txt: everyday words, an empty line, then other real words */
export function readWords(text) {
  const [common, rare] = text.trim().toUpperCase().split(/\r?\n\r?\n/).map((part) => part.split(/\r?\n/))
  return { common, all: new Set([...common, ...rare]) }
}

/**
 * One round. Players share the board and take turns: finding a word or passing ends a turn, and a
 * word only counts for whoever finds it first. With one player, every turn is theirs.
 */
export class Round {
  constructor({ letters, players = 1, limit = null, found = [], turn = 0, passes = 0, left = limit }, words) {
    Object.assign(this, { letters, players, limit, found, turn, passes, left })
    this.words = words
    this.answers = solve(letters, words.common)
    this.over = false
  }

  /** Tries a word for the player whose turn it is. Returns "found", or why it doesn't count */
  submit(word) {
    if (this.over) return "over"
    if (word.length < MIN_LENGTH) return "short"
    if (this.found.some((f) => f.word === word)) return "taken"
    const path = this.answers.get(word) ?? findPath(this.letters, word)
    if (!path) return "off-board"
    if (!this.words.all.has(word)) return "unknown"
    this.found.push({ word, player: this.turn })
    this.passes = 0
    this.nextTurn()
    return "found"
  }

  /** Skips a turn. Once everyone has passed in a row, the round is over */
  pass() {
    if (++this.passes >= this.players) this.over = true
    else this.nextTurn()
  }

  nextTurn() {
    this.turn = (this.turn + 1) % this.players
    if (this.players > 1) this.left = this.limit
  }

  end() {
    this.over = true
  }

  wordsOf(player) {
    return this.found.filter((f) => f.player === player).map((f) => f.word)
  }
  scoreOf(player) {
    return total(this.wordsOf(player))
  }
  /** What the computer finds at the end: every everyday word nobody got */
  get missed() {
    const found = new Set(this.found.map((f) => f.word))
    return [...this.answers.keys()].filter((word) => !found.has(word))
  }
  get winners() {
    const scores = Array.from({ length: this.players }, (_, p) => this.scoreOf(p))
    const best = Math.max(...scores)
    return best ? scores.flatMap((score, p) => (score === best ? [p] : [])) : []
  }
  pathOf(word) {
    return this.answers.get(word) ?? findPath(this.letters, word)
  }

  toJSON() {
    const { letters, players, limit, found, turn, passes, left } = this
    return { letters, players, limit, found, turn, passes, left }
  }
}

export const total = (words) => words.reduce((sum, word) => sum + pointsFor(word), 0)
/** Longest first, then A to Z */
export const byLength = (a, b) => b.length - a.length || a.localeCompare(b)
