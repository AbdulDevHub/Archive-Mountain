/**
 * War: each round both sides turn over a card and the higher one wins.
 * A tie is a "war" that nobody wins. The front line between the two lands
 * moves with the score, so you can see who is ahead at a glance.
 */
const VALUES = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"]
const NAMES = { J: "Jack", Q: "Queen", K: "King", A: "Ace" }
const SUITS = ["spades", "hearts", "clubs", "diamonds"]
const ROUNDS = (VALUES.length * SUITS.length) / 2

/** Suit shapes in a 20-unit box */
const SUIT_PATHS = {
  hearts: "M10 18C4 13 1 10 1 6.200A4.700 4.700 0 0 1 10 4.200 4.700 4.700 0 0 1 19 6.200C19 10 16 13 10 18Z",
  diamonds: "M10 .8 17.500 10 10 19.200 2.500 10Z",
  spades: "M10 1C14 5 19 8 19 12.200a4.300 4.300 0 0 1-7.600 2.700c.2 1.900.8 3.100 1.900 4.100H6.700c1.100-1 1.700-2.200 1.900-4.100A4.300 4.300 0 0 1 1 12.200C1 8 6 5 10 1Z",
  clubs: "M10 1a4.300 4.300 0 0 1 3.700 6.500A4.300 4.300 0 1 1 11.400 14.400c.2 2 .8 3.400 1.900 4.600H6.700c1.100-1.200 1.700-2.600 1.900-4.600A4.300 4.300 0 1 1 6.300 7.500 4.300 4.300 0 0 1 10 1Z",
}

/** Where the suit marks sit on number cards: columns 0, 1, 2 and height 0 (top) to 1 (bottom) */
const [L, M, R] = [0, 1, 2]
const PIPS = {
  2: [[M, 0], [M, 1]],
  3: [[M, 0], [M, 0.5], [M, 1]],
  4: [[L, 0], [R, 0], [L, 1], [R, 1]],
  5: [[L, 0], [R, 0], [M, 0.5], [L, 1], [R, 1]],
  6: [[L, 0], [R, 0], [L, 0.5], [R, 0.5], [L, 1], [R, 1]],
  7: [[L, 0], [R, 0], [M, 0.25], [L, 0.5], [R, 0.5], [L, 1], [R, 1]],
  8: [[L, 0], [R, 0], [M, 0.25], [L, 0.5], [R, 0.5], [M, 0.75], [L, 1], [R, 1]],
  9: [[L, 0], [R, 0], [L, 0.333], [R, 0.333], [M, 0.5], [L, 0.667], [R, 0.667], [L, 1], [R, 1]],
  10: [[L, 0], [R, 0], [M, 0.167], [L, 0.333], [R, 0.333], [L, 0.667], [R, 0.667], [M, 0.833], [L, 1], [R, 1]],
}

const suitMark = (suit, x, y, size, flip) =>
  `<path d="${SUIT_PATHS[suit]}" transform="translate(${x} ${y}) ${flip ? "rotate(180)" : ""} scale(${size / 20}) translate(-10 -10)"/>`

/** A playing card, 100 by 140 */
function cardFace({ value, suit }) {
  const corner = `<g><text x="13" y="23" text-anchor="middle" ${value === "10" ? 'textLength="19" lengthAdjust="spacingAndGlyphs"' : ""}>${value}</text>${suitMark(suit, 13, 35, 13)}</g>`
  let middle
  if (PIPS[value]) middle = PIPS[value].map(([column, y]) => suitMark(suit, 32 + column * 18, 27 + y * 86, 17, y > 0.5)).join("")
  else if (value === "A") middle = suitMark(suit, 50, 70, 58)
  else middle = `<text class="big" x="50" y="80" text-anchor="middle">${value}</text>${suitMark(suit, 50, 102, 24)}`
  return `<svg viewBox="0 0 100 140" class="is-${suit}" role="img" aria-label="${nameOf({ value, suit })}">${corner}<g transform="rotate(180 50 70)">${corner}</g>${middle}</svg>`
}

// ---------- The game ----------

const $ = (id) => document.getElementById(id)
const cards = { dealer: $("dealer-card"), you: $("your-card") }
const scores = { dealer: $("dealer-score"), you: $("your-score") }
const still = matchMedia("(prefers-reduced-motion: reduce)")
const nameOf = ({ value, suit }) => `${NAMES[value] ?? value} of ${suit}`

/** Turn both cards face down, and take the old faces away from screen readers */
function putAway() {
  for (const card of Object.values(cards)) {
    card.className = "card"
    card.querySelector(".card__face").setAttribute("aria-hidden", "true")
  }
}

const wait = (ms) => new Promise((done) => setTimeout(done, still.matches ? Math.min(ms, 60) : ms))

let deck = []
let tally = { dealer: 0, you: 0, war: 0 }
let busy = false
/** Goes up with every new game, so a round that is still playing out knows to stop */
let game = 0

function shuffledDeck() {
  const all = SUITS.flatMap((suit) => VALUES.map((value) => ({ value, suit })))
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return all
}

function show() {
  scores.dealer.textContent = tally.dealer
  scores.you.textContent = tally.you
  const left = deck.length / 2
  $("left").textContent = left === 0 ? "Last round played" : left === 1 ? "1 round left" : `${left} rounds left`
  // Every point moves the front a little; the last round hands the winner the whole field
  const lead = tally.you - tally.dealer
  const push = left === 0 && lead ? Math.sign(lead) * 62 : Math.max(-15, Math.min(15, lead * 2))
  $("front").style.setProperty("--push", `${push}%`)
}

function newGame() {
  game++
  busy = false
  deck = shuffledDeck()
  tally = { dealer: 0, you: 0, war: 0 }
  $("rounds").innerHTML = "<li></li>".repeat(ROUNDS)
  putAway()
  $("news").textContent = "Higher card wins"
  $("draw").disabled = false
  show()
}

async function draw() {
  if (busy || !deck.length) return
  busy = true
  const mine = game
  const stale = () => mine !== game
  $("draw").disabled = true

  // Put the old cards away, face down
  if (cards.you.classList.contains("is-up")) {
    putAway()
    await wait(220)
    if (stale()) return
  }
  const drawn = { dealer: deck.pop(), you: deck.pop() }
  for (const side of ["dealer", "you"]) {
    const face = cards[side].querySelector(".card__face")
    face.innerHTML = cardFace(drawn[side])
    face.removeAttribute("aria-hidden")
    cards[side].classList.add("is-up")
    await wait(180)
    if (stale()) return
  }
  await wait(260)
  if (stale()) return

  const gap = VALUES.indexOf(drawn.you.value) - VALUES.indexOf(drawn.dealer.value)
  const winner = gap > 0 ? "you" : gap < 0 ? "dealer" : "war"
  tally[winner]++
  $("rounds").children[ROUNDS - deck.length / 2 - 1].className = `is-${winner}`
  if (winner === "war") {
    for (const card of Object.values(cards)) card.classList.add("is-war")
    $("news").textContent = "War! A tie, so nobody gains ground"
  } else {
    const loser = winner === "you" ? "dealer" : "you"
    cards[winner].classList.add("is-winner")
    cards[loser].classList.add("is-loser")
    $("news").textContent = winner === "you" ? "You take this one" : "The dealer takes this one"
  }
  // Heard, not seen: which cards decided it
  const heard = document.createElement("span")
  heard.className = "heard"
  heard.textContent = `. You: ${nameOf(drawn.you)}. Dealer: ${nameOf(drawn.dealer)}.`
  $("news").append(heard)
  show()

  await wait(deck.length ? 180 : 1100)
  if (stale()) return
  busy = false
  if (deck.length) {
    $("draw").disabled = false
    // Disabling the button dropped its focus; give it back unless the player moved on
    if (document.activeElement === document.body) $("draw").focus({ preventScroll: true })
  } else finish()
}

function finish() {
  const { dealer, you, war } = tally
  $("over-title").textContent = you > dealer ? "You Won The War" : you < dealer ? "The Dealer Won" : "A Truce"
  $("over-text").textContent = `You took ${you}, the dealer took ${dealer}, and ${war === 1 ? "1 round was" : `${war} rounds were`} tied.`
  $("over").showModal()
}

$("draw").addEventListener("click", draw)
$("new-game").addEventListener("click", newGame)
$("over").addEventListener("close", () => {
  newGame()
  $("draw").focus({ preventScroll: true })
})
// Space or Enter anywhere draws, unless a button already has it
document.addEventListener("keydown", (e) => {
  if ((e.key !== " " && e.key !== "Enter") || e.repeat || $("over").open || e.target.closest("button")) return
  e.preventDefault()
  draw()
})

newGame()
