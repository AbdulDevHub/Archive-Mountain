import { DICE, findPath, lettersOf, shake, spellPath } from "./board.js"
import { clockText, drawSand, flip } from "./clock.js"
import { byLength, readWords, Round, total } from "./round.js"
import { play, soundOn, toggleSound } from "./sound.js"
import { store } from "./store.js"
import { Tray } from "./tray.js"

const $ = (id) => document.getElementById(id)
const count = (n, thing) => `${n} ${thing}${n === 1 ? "" : "s"}`
const LIMIT = { alone: 180, turn: 30 }

let words
let round = null
let word = ""
let ticking = 0
let flash = 0

const tray = new Tray($("tray"), {
  onPath(path) {
    const longer = path.length > word.length
    setWord(spellPath(round.letters, path))
    if (longer) play.pick(path.length)
  },
  onSubmit: submit,
})

/** Dice for letters that didn't come from a shake: the letter on top, any others around it */
const diceFor = (letters) => [...letters].map((letter) => ({ die: letter + "AEINRST".replace(letter, "").slice(0, 5), face: 0 }))

function screen(name) {
  document.body.dataset.screen = name
  tray.enabled = name === "playing"
  tray.element.inert = name !== "playing"
}

function say(text, tone = "") {
  $("message").textContent = text
  $("message").dataset.tone = tone
}

function setWord(next, onBoard = true) {
  word = next
  $("spelled").textContent = word
  $("spelled").classList.toggle("off", !onBoard)
  $("enter").hidden = !word
}

// Setup

const form = $("setup")
const setting = (name) => form.elements[name].value

function showSetup() {
  screen("setup")
  clearInterval(ticking)
  round = null
  setWord("")
  tray.place(diceFor("SOGMBTGLURDEGITC"))
  tray.show([4, 1, 2, 6, 7, 11])
  drawSand(1, false)
  $("clock").classList.remove("low")
  $("continue").hidden = !store.get("save")
  say("Shake the tray and find words before the sand runs out")
  readForm()
}

function readForm() {
  const alone = setting("players") === "1"
  const size = Number(setting("size"))
  $("timed-label").textContent = alone ? "3 Minutes" : "30 Seconds A Turn"
  $("own").hidden = setting("letters") !== "own"
  $("own-label").textContent = `Type ${size * size} letters, row by row`
  $("start").textContent = setting("letters") === "own" ? "Set The Tray" : "Shake The Tray"
  $("time").textContent = setting("time") === "free" ? "No Limit" : clockText(alone ? LIMIT.alone : LIMIT.turn)
  $("own-note").textContent = "A Q counts as Qu."
  $("own-letters").removeAttribute("aria-invalid")
}
form.addEventListener("input", (e) => {
  if (e.target !== $("own-letters")) return readForm()
  const typed = e.target.value.toUpperCase().replace(/[^A-Z]/g, "")
  $("own-note").textContent = `${typed.length} of ${Number(setting("size")) ** 2} letters. A Q counts as Qu.`
  e.target.removeAttribute("aria-invalid")
})
form.addEventListener("submit", (e) => {
  e.preventDefault()
  start()
})

function start() {
  if (!words) return
  const size = Number(setting("size"))
  const players = Number(setting("players"))
  const limit = setting("time") === "free" ? null : players === 1 ? LIMIT.alone : LIMIT.turn
  const options = { players, limit }

  if (setting("letters") === "own") {
    const letters = $("own-letters").value.toUpperCase().replace(/[^A-Z]/g, "")
    if (letters.length !== size * size) {
      $("own-note").textContent = `A ${size} × ${size} board needs ${size * size} letters. You have ${letters.length}.`
      $("own-letters").setAttribute("aria-invalid", "true")
      $("own-letters").focus()
      return
    }
    return begin(new Round({ ...options, letters }, words), diceFor(letters))
  }
  // Shake again if the tray has next to nothing in it, which happens about once in ten shakes
  let roll, next
  do {
    roll = shake(size)
    next = new Round({ ...options, letters: lettersOf(roll) }, words)
  } while (next.answers.size < 12)
  begin(next, roll)
}

async function begin(next, roll) {
  round = next
  setWord("")
  screen("playing")
  tray.enabled = false
  say("")
  drawPlayers()
  drawTime()
  $("pass").hidden = round.players === 1
  if (innerWidth < 1000) scrollTo({ top: 0 })
  play.shake()
  if (round.limit) flip()
  await tray.shake(roll)
  if (round !== next || round.over) return
  tray.enabled = true
  say(round.players > 1 ? `Player ${round.turn + 1}, you're up` : `Find as many words as you can`)
  save()
  startClock()
}

// Playing

function startClock() {
  clearInterval(ticking)
  let last = performance.now()
  ticking = setInterval(() => {
    const now = performance.now()
    const passed = (now - last) / 1000
    last = now
    if (!round.limit || document.hidden || $("help").open) return
    round.left = Math.max(0, round.left - passed)
    drawTime()
    if (round.left > 0) return
    if (round.players === 1) return finish("Time's up")
    pass("Time's up")
  }, 100)
}

function drawTime() {
  $("time").textContent = round.limit ? clockText(Math.ceil(round.left)) : "No Limit"
  $("clock").classList.toggle("low", Boolean(round.limit) && round.left <= 10)
  drawSand(round.limit ? round.left / round.limit : 1, Boolean(round.limit) && !round.over)
}

function drawPlayers() {
  $("players").replaceChildren(
    ...Array.from({ length: round.players }, (_, p) => {
      const item = document.createElement("li")
      item.className = round.players > 1 && p === round.turn ? "now" : ""
      if (item.className) item.setAttribute("aria-current", "true")
      const name = document.createElement("span")
      name.textContent = round.players > 1 ? `Player ${p + 1}` : count(round.found.length, "Word")
      const score = document.createElement("b")
      score.textContent = count(round.scoreOf(p), "Point")
      item.append(name, score)
      return item
    }),
  )
  $("found").replaceChildren(...[...round.found].reverse().map(({ word, player }) => wordItem(word, round.players > 1 ? `P${player + 1}` : "")))
  $("nothing-yet").hidden = round.found.length > 0
}

/** A word that lights up on the dice when pointed at, focused or pressed */
function wordItem(text, note = "") {
  const item = document.createElement("li")
  const button = document.createElement("button")
  button.type = "button"
  button.className = "word"
  button.textContent = text
  if (note) {
    const small = document.createElement("small")
    small.textContent = note
    button.append(" ", small)
  }
  const on = () => {
    if (word) return
    clearTimeout(flash)
    tray.show(round.pathOf(text) ?? [])
  }
  const off = () => word || tray.show([])
  button.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && on())
  button.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && off())
  button.addEventListener("focus", on)
  button.addEventListener("blur", off)
  button.addEventListener("click", on)
  item.append(button)
  return item
}

const REASONS = {
  short: (w) => `${w} is too short. Use 4 letters or more`,
  taken: (w) => `${w} is already taken`,
  "off-board": (w) => `${w} isn't on this board`,
  unknown: (w) => `${w} isn't in the word list`,
}

function submit() {
  if (!round || !word || !tray.enabled) return
  const tried = word
  const path = tray.path.length ? tray.path : []
  const player = round.turn
  const result = round.submit(tried)
  setWord("")
  tray.setPath([], { quiet: true })
  if (result === "over") return
  tray.show(path, result === "found" ? "good" : "bad")
  clearTimeout(flash)
  flash = setTimeout(() => word || tray.show([]), 650)

  if (result !== "found") {
    play.bad()
    return say(REASONS[result](tried), "bad")
  }
  const points = total([tried])
  play.good(points)
  say(round.players > 1 ? `${tried}: ${count(points, "point")} for Player ${player + 1}. Player ${round.turn + 1}, you're up` : `${tried}: ${count(points, "point")}`, "good")
  if (round.players > 1 && round.limit) flip()
  drawPlayers()
  drawTime()
  save()
}

function pass(why = "") {
  round.pass()
  if (round.over) return finish(why || "Everyone passed")
  setWord("")
  tray.setPath([], { quiet: true })
  say(`${why ? `${why}. ` : ""}Player ${round.turn + 1}, you're up`)
  if (round.limit) flip()
  drawPlayers()
  drawTime()
  save()
}

function save() {
  if (round && !round.over && document.body.dataset.screen === "playing") store.set("save", round)
}
addEventListener("pagehide", save)
document.addEventListener("visibilitychange", () => document.hidden && save())

// Results

function finish(why) {
  round.end()
  clearInterval(ticking)
  clearTimeout(flash)
  store.remove("save")
  setWord("")
  tray.setPath([], { quiet: true })
  screen("results")
  drawTime()
  play.end()
  say(why)

  const { winners, players, missed } = round
  const best = Math.max(...Array.from({ length: players }, (_, p) => round.scoreOf(p)))
  const names = winners.map((p) => `Player ${p + 1}`)
  $("result-title").textContent =
    players === 1 ? `You Scored ${count(best, "Point")}` : !names.length ? "Nobody Scored" : names.length === 1 ? `${names[0]} Wins With ${count(best, "Point")}` : `${names.slice(0, -1).join(", ")} And ${names.at(-1)} Tie`
  $("result-text").textContent = missed.length
    ? `The computer found ${count(missed.length, round.found.length ? "more word" : "word")}, worth ${count(total(missed), "point")}. Pick a word to see it on the dice.`
    : "You left nothing for the computer to find."

  const lists = []
  for (let p = 0; p < players; p++) lists.push(wordList(players > 1 ? `Player ${p + 1}` : "Your Words", round.wordsOf(p)))
  lists.push(wordList("Computer", missed))
  $("lists").replaceChildren(...lists)

  if (players === 1) keepRecord(best)
  $("record").hidden = players > 1
  $("share").textContent = "Copy Board Link"
  $("result-title").focus({ preventScroll: true })
}

function wordList(title, list) {
  const section = document.createElement("section")
  const heading = document.createElement("h3")
  heading.textContent = title
  const score = document.createElement("small")
  score.textContent = `${count(list.length, "word")}, ${count(total(list), "point")}`
  heading.append(" ", score)
  section.append(heading)
  if (!list.length) return section
  const items = document.createElement("ul")
  items.className = "words"
  items.append(...[...list].sort(byLength).map((w) => wordItem(w)))
  section.append(items)
  return section
}

function keepRecord(score) {
  const old = store.get("record") ?? { rounds: 0, points: 0, words: 0, best: 0, longest: "" }
  const longest = [old.longest, ...round.wordsOf(0)].sort((a, b) => b.length - a.length)[0]
  const record = { rounds: old.rounds + 1, points: old.points + score, words: old.words + round.found.length, best: Math.max(old.best, score), longest }
  store.set("record", record)
  const rows = [
    ["Rounds Played", record.rounds],
    ["Best Score", record.best],
    ["Words Per Round", (record.words / record.rounds).toFixed(1)],
    ["Longest Word", record.longest || "None yet"],
  ]
  $("record").replaceChildren(
    ...rows.map(([name, value]) => {
      const row = document.createElement("div")
      const term = document.createElement("dt")
      const detail = document.createElement("dd")
      term.textContent = name
      detail.textContent = value
      row.append(term, detail)
      return row
    }),
  )
}

$("share").addEventListener("click", async () => {
  const link = new URL(`#board=${round.letters}`, location.href.split("#")[0]).href
  try {
    await navigator.clipboard.writeText(link)
    $("share").textContent = "Link Copied"
  } catch {
    say(link)
  }
})

// Buttons and keys

$("enter").addEventListener("click", submit)
$("pass").addEventListener("click", () => tray.enabled && pass())
$("end").addEventListener("click", () => finish("Round over"))
$("again").addEventListener("click", () => {
  form.elements.letters.value = "dice"
  readForm()
  start()
})
$("change").addEventListener("click", showSetup)
$("continue").addEventListener("click", () => {
  const saved = store.get("save")
  let last
  try {
    last = new Round(saved, words)
    if (!last.answers.size && !last.found.length) throw new Error("Empty board")
  } catch {
    store.remove("save")
    $("continue").hidden = true
    return say("Your last round couldn't be opened. Start a new one", "bad")
  }
  begin(last, diceFor(last.letters))
})
$("help-open").addEventListener("click", () => $("help").showModal())
$("help").addEventListener("click", (e) => e.target === $("help") && $("help").close())

const drawSound = () => {
  $("sound").textContent = soundOn() ? "Sound On" : "Sound Off"
}
$("sound").addEventListener("click", () => {
  toggleSound()
  drawSound()
})

addEventListener("keydown", (e) => {
  if (!tray.enabled || $("help").open || e.ctrlKey || e.metaKey || e.altKey) return
  let next = word
  if (/^[a-z]$/i.test(e.key)) next += e.key.toUpperCase()
  else if (e.key === "Backspace") next = word.slice(0, -1)
  else if (e.key === "Escape") next = ""
  else if (e.key === "Enter" && word) {
    // Before the focused button hears it, so Enter never presses Pass by accident
    e.preventDefault()
    return submit()
  } else return
  if (next.length > round.letters.length * 2) return
  e.preventDefault()
  const path = next ? findPath(round.letters, next, { unfinished: true }) : []
  if (path && next.length > word.length) play.pick(path.length)
  tray.setPath(path ?? [], { quiet: true })
  setWord(next, Boolean(path))
})

// Start

const shared = /^#board=([a-z]+)$/i.exec(location.hash)?.[1].toUpperCase()
if (shared && [4, 5].some((size) => DICE[size].length === shared.length)) {
  form.elements.size.value = String(Math.sqrt(shared.length))
  form.elements.letters.value = "own"
  $("own-letters").value = shared
}
drawSound()
showSetup()
$("start").disabled = $("continue").disabled = true
try {
  const response = await fetch("words.txt")
  if (!response.ok) throw new Error(response.status)
  words = readWords(await response.text())
  $("start").disabled = $("continue").disabled = false
} catch {
  say("The word list didn't load. Check your connection and reload the page.", "bad")
}
