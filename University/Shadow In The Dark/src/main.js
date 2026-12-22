/** Runs the page: setup, keys, messages and results. The rules are all in the .s file. */
import { assemble } from "./assembler.js"
import { CodeView } from "./codeView.js"
import { ShadowGame } from "./game.js"
import { describe, Room } from "./room.js"

const $ = (id) => document.getElementById(id)
const KEYS = { ArrowUp: "w", ArrowLeft: "a", ArrowDown: "s", ArrowRight: "d" }

const source = await (await fetch("Shadow%20In%20The%20Dark.s")).text()
const program = assemble(source)
const room = new Room($("room"))
const code = new CodeView({ lines: $("lines"), map: $("map"), path: $("path"), caption: $("caption"), count: $("count"), registers: $("registers"), replay: $("replay") }, source, program)

let game
let playing = false // true while keys should reach the program

$("fear-ticks").innerHTML = Array.from({ length: 21 }, (_, i) => `<path d="M60 ${i % 5 ? 9 : 6}V14" transform="rotate(${-90 + i * 9} 60 60)" ${i > 13 ? 'class="high"' : ""}/>`).join("")

function setup() {
  playing = false
  document.body.dataset.screen = "setup"
  game = new ShadowGame(program)
  $("setup").hidden = false
  $("result").hidden = true
  $("whose-turn").textContent = ""
  $("goal").textContent = ""
  previewSize()
  showFear(0)
  report()
  $("message").textContent = "The program is waiting for a number of players."
}

const chosenSize = () => $("setup").elements.size.value.split("x").map(Number)
const previewSize = () => room.empty(...chosenSize())

function begin() {
  const [width, height] = chosenSize()
  game.begin({ players: Number($("setup").elements.players.value), width, height })
  $("setup").hidden = true
  takeTurn("print_board")
}

/** Types a key into the program and shows what came of it */
function press(key) {
  if (!playing) return
  const turn = game.press(key)
  if (key === "q") return setup()
  takeTurn(whatMattered(turn, key))
}

/** The function worth reading after a turn */
function whatMattered(turn, key) {
  if (key === "u") return "pop_state"
  if (key === "r") return "reset_to_initial_map"
  if (turn.candleLit) return "check_candle_interaction"
  if (turn.strike) return "check_shadow_proximity"
  if (turn.messages.includes("You picked up a match!")) return "check_match_pickup"
  return turn.calls.some(([name]) => name === "move_shadow") ? "move_shadow" : "move_character"
}

function takeTurn(focus) {
  const { turn } = game
  document.body.dataset.screen = "play"
  playing = !turn.over && !turn.waitingForNextPlayer
  $("result").hidden = true
  room.draw(turn)
  $("room").setAttribute("aria-label", describe(turn))
  showFear(turn.fear)
  $("whose-turn").textContent = turn.players > 1 ? `Player ${Math.min(turn.player, turn.players)}` : ""
  $("goal").textContent = turn.candleLit ? "You made it" : turn.lost ? "Too late" : turn.hasMatch ? "Light the candle" : "Find the match"
  const news = turn.messages.filter((m) => !/^(Player|WINNER|TIE|NO WINNER|THANKS|PLAYER)/.test(m))
  $("message").textContent = (playing ? news.join(" ") : news.at(-1)) || `Fear ${turn.fear}. ${turn.savedMoves} ${turn.savedMoves === 1 ? "move" : "moves"} saved on the stack for undo.`
  report(focus)
  if (!playing) showResult(turn)
}

function report(focus = "_start") {
  code.show(game.turn, focus)
  code.showRegisters(game.machine)
  $("raw").textContent = game.machine.output.slice(-6000)
  $("raw").scrollTop = $("raw").scrollHeight
}

function showFear(fear) {
  $("fear").setAttribute("aria-valuenow", fear)
  $("fear").style.setProperty("--fear", fear / 100)
  document.body.style.setProperty("--fear", fear / 100)
  $("fear-value").textContent = fear
}

function showResult(turn) {
  const { ranking, winners, players, waitingForNextPlayer } = turn
  const survived = turn.candleLit
  let title = survived ? "You Survived The Night" : "The Shadows Took You"
  let text = survived ? (turn.fear ? `You lit the candle with ${turn.fear} fear.` : "You lit the candle without a moment of fear.") : "Your fear reached 100 before the candle was lit."
  if (waitingForNextPlayer) {
    title = `Player ${turn.player - 1} ${survived ? "Survived" : "Was Taken"}`
    text = `Final fear: ${turn.fear}. Pass the keyboard to player ${turn.player}, who starts in the same room.`
  } else if (players > 1) {
    title = !winners.length ? "Nobody Survived" : winners.length > 1 ? "It's A Tie" : `Player ${winners[0]} Wins`
    text = !winners.length ? "The shadows took everyone." : "The lowest fear wins."
  }
  $("result-title").textContent = title
  $("result-text").textContent = text
  $("ranking").innerHTML = players > 1 ? ranking.map((r) => `<li${winners.includes(r.player) ? ' class="best"' : ""}><span>Player ${r.player}</span><strong>${r.fear}</strong></li>`).join("") : ""
  $("next").textContent = waitingForNextPlayer ? `Start Player ${turn.player}'s Turn` : "Play Again"
  $("change").hidden = waitingForNextPlayer
  // Let the ending play out in the room before covering it
  clearTimeout(showResult.timer)
  const shown = game
  showResult.timer = setTimeout(() => {
    if (game !== shown || playing) return
    $("result").hidden = false
    $("result-title").focus({ preventScroll: true })
  }, 1100)
}

$("setup").addEventListener("change", previewSize)
$("setup").addEventListener("submit", (event) => {
  event.preventDefault()
  begin()
  $("room").scrollIntoView({ block: "nearest" })
})
$("next").addEventListener("click", () => {
  if (game.turn.waitingForNextPlayer) {
    game.press("\n")
    return takeTurn("reset_to_initial_map")
  }
  game = new ShadowGame(program)
  begin()
})
$("change").addEventListener("click", () => {
  setup()
  $("start").focus()
})

document.querySelector(".controls").addEventListener("click", (event) => {
  const key = event.target.closest("[data-key]")?.dataset.key
  if (key) press(key)
})
$("room").addEventListener("click", (event) => {
  const key = playing && room.directionTo(event, game.turn.character)
  if (key) press(key)
})
document.addEventListener("keydown", (event) => {
  if (!playing || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.key in KEYS && event.target.closest?.("#lines, #raw")) return // let these scroll
  const key = KEYS[event.key] ?? event.key.toLowerCase()
  if (!"wasdurq".includes(key) || key.length !== 1) return
  event.preventDefault()
  press(key)
})

$("replay").addEventListener("click", () => {
  if (code.replaying) {
    code.stop()
    return code.showRegisters(game.machine)
  }
  if (game.before) code.replay(game.before.clone())
})

for (const view of ["room", "raw"])
  $(`view-${view}`).addEventListener("click", () => {
    for (const other of ["room", "raw"]) {
      $(other).hidden = other !== view
      $(`view-${other}`).setAttribute("aria-pressed", other === view)
    }
    $("raw").scrollTop = $("raw").scrollHeight
  })

setup()
document.body.dataset.ready = ""
