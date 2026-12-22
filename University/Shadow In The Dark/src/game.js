/**
 * Connects the page to the assembly program.
 *
 * There are no game rules here. The page types keys into the program, then
 * reads back what it printed and the few bytes it keeps in memory.
 */
import { Machine } from "./machine.js"

const BOARD_ROW = /^[#@MC*S.]{5,}$/
const RANK = /^(\d+)\. Player (\d+) => Fear: (\d+)$/

export class ShadowGame {
  constructor(program, clock) {
    this.machine = new Machine(program, clock)
    this.program = program
    this.before = null // the machine as it was before the last key, for the slow replay
    this.turn = this.advance()
  }

  /** Answers the three questions the program asks at the start */
  begin({ players, width, height }) {
    return this.send(players, width, height)
  }

  /** Types one key: w a s d to move, u undo, r restart, q quit, "\n" for the next player */
  press(key) {
    return this.send(key)
  }

  send(...values) {
    this.before = this.machine.clone()
    for (const machine of [this.before, this.machine]) values.forEach((value) => machine.feed(value))
    return (this.turn = this.advance())
  }

  /** Runs until the program wants input again, and reports everything that happened */
  advance() {
    const { machine, program } = this
    const printedFrom = machine.output.length
    const stepsFrom = machine.steps
    const calls = new Map() // function name -> instructions it ran itself
    const stack = [functionAt(program, machine.pc)]
    let counted = machine.steps
    let strike = null

    const settle = () => {
      const name = stack.at(-1) ?? "_start"
      calls.set(name, (calls.get(name) ?? 0) + machine.steps - counted)
      counted = machine.steps
    }
    machine.onCall = (address, kind) => {
      settle()
      if (kind === "return") return void stack.pop()
      const name = program.functions.get(address)
      stack.push(name)
      // The shadow is about to jump away, so this is where it caught the player
      if (name === "respawn_shadow") strike = machine.read("shadowMonster", 2)
    }
    machine.hits.fill(0)
    machine.run()
    settle()
    machine.onCall = null

    const printed = machine.output.slice(printedFrom)
    const rows = printed.split("\n")
    const messages = rows.filter((row) => row.startsWith(">>> ")).map((row) => row.slice(4))
    const lineHits = new Map()
    machine.hits.forEach((count, i) => count && lineHits.set(program.lines[i], Math.max(count, lineHits.get(program.lines[i]) ?? 0)))

    return {
      printed,
      steps: machine.steps - stepsFrom,
      calls: [...calls].filter(([, steps]) => steps > 0),
      lineHits,
      strike,
      messages,
      lost: messages.some((m) => m.startsWith("GAME OVER")),
      winners: winnersIn(messages),
      ranking: rows.map((row) => RANK.exec(row)).filter(Boolean).map(([, rank, player, fear]) => ({ rank: +rank, player: +player, fear: +fear })),
      waitingForNextPlayer: machine.status === "waiting" && printed.endsWith("Press ENTER for next player..."),
      over: machine.status === "exited",
      ...this.state(rows),
    }
  }

  state(rows) {
    const { machine } = this
    const [width, height] = machine.read("gridsize", 2)
    const drawn = rows.filter((row) => BOARD_ROW.test(row)).slice(-height)
    return {
      width,
      height,
      board: drawn.length === height ? drawn : null, // exactly as print_board printed it
      character: machine.read("character", 2),
      shadow: machine.read("shadowMonster", 2),
      match: machine.read("match", 2),
      candle: machine.read("candle", 2),
      fear: machine.read("fearFactor")[0],
      hasMatch: machine.read("hasMatch")[0] === 1,
      candleLit: machine.read("candleLit")[0] === 1,
      player: machine.read("current_player", 1, "word")[0] + 1,
      players: machine.read("num_players", 1, "word")[0],
      savedMoves: (machine.read("undo_stack_base", 1, "word")[0] - machine.registers[2]) / 8,
    }
  }
}

/** The players the program names as winners: one, several in a tie, or none */
function winnersIn(messages) {
  const line = messages.find((m) => /^(WINNER|TIE):/.test(m))
  return line ? line.split(" with ")[0].match(/\d+/g).map(Number) : []
}

/** The function an address belongs to: the last one that starts at or before it */
export function functionAt(program, address) {
  let [found, start] = ["_start", -1]
  for (const [at, name] of program.functions) if (at <= address && at > start) [found, start] = [name, at]
  return found
}
