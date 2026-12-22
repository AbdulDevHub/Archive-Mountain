import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { assemble } from "../src/assembler.js"
import { ShadowGame } from "../src/game.js"
import { Machine } from "../src/machine.js"

const program = assemble(readFileSync(new URL("../Shadow In The Dark.s", import.meta.url), "utf8"))
const play = (seed, width, height, players = 1) => {
  const game = new ShadowGame(program, () => seed)
  game.begin({ players, width, height })
  return game
}
const distance = ([ax, ay], [bx, by]) => Math.abs(ax - bx) + Math.abs(ay - by)

/** Walks to a tile, ignoring the shadow */
function walkTo(game, target) {
  while (distance(game.turn.character, target) && !game.turn.over && !game.turn.waitingForNextPlayer) {
    const [x, y] = game.turn.character
    game.press(target[0] > x ? "d" : target[0] < x ? "a" : target[1] > y ? "s" : "w")
  }
}

test("the random numbers are Park and Miller's", () => {
  // Their paper gives this check: starting from 1, the 10,000th number is 1043618065
  const machine = new Machine(program)
  const { address } = program.symbols.get("rand")
  const seed = program.symbols.get("seed").address
  machine.view.setInt32(seed, 1, true)
  for (let i = 0; i < 10_000; i++) {
    machine.pc = address
    machine.registers[10] = 100
    machine.registers[1] = program.entry
    while (machine.pc !== program.entry) machine.step()
  }
  assert.equal(machine.view.getInt32(seed, true), 1043618065)
})

test("every board size starts with four things on four different tiles", () => {
  for (let width = 5; width <= 12; width++)
    for (let height = 5; height <= 12; height++)
      for (let seed = 1; seed <= 3; seed++) {
        const { turn } = play(seed * 7919, width, height)
        const spots = [turn.character, turn.match, turn.candle, turn.shadow]
        assert.equal(new Set(spots.map(String)).size, 4, `${width}x${height}`)
        for (const [x, y] of spots) assert.ok(x > 0 && y > 0 && x < width - 1 && y < height - 1)
        assert.deepEqual(turn.board.map((row) => row.length), Array(height).fill(width))
      }
})

test("the shadow always finds somewhere to go, even from the middle of a 5x5 board", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const game = play(seed * 104729, 5, 5)
    for (let i = 0; i < 40 && !game.turn.over; i++) {
      walkTo(game, i % 2 ? [2, 2] : [1 + (i % 3), 1])
      assert.notEqual(game.machine.status, "ready", "the program is stuck in a loop")
    }
  }
})

test("a caught player gains 10 fear and the shadow leaves for a tile at least 3 steps away", () => {
  let caught = 0
  for (let seed = 1; seed <= 30; seed++) {
    const game = play(seed * 1299709, 10, 8)
    for (let i = 0; i < 40 && !game.turn.over; i++) {
      const before = game.turn.fear
      const turn = game.press("wdsa"[(i >> 1) % 4])
      if (!turn.strike) continue
      caught++
      assert.equal(turn.fear, before + 10)
      assert.ok(Math.max(...turn.strike.map((v, axis) => Math.abs(v - turn.character[axis]))) <= 1)
      assert.ok(distance(turn.shadow, turn.character) >= 3)
      assert.ok(turn.messages.some((m) => m === `Fear increased! Fear gauge: ${turn.fear}`))
    }
  }
  assert.ok(caught > 20)
})

test("undo goes all the way back, past the old limit of 512 moves", () => {
  const game = play(77, 30, 20)
  const start = game.turn
  const pointers = () => ["player_scores_ptr", "player_ids_ptr"].map((name) => game.machine.read(name, 1, "word")[0])
  const before = pointers()
  let moves = 0
  for (let i = 0; i < 4000 && moves < 1500; i++) {
    // Undo a catch straight away, so the game never ends
    const turn = game.press("dsaw"[i % 4])
    if (turn.strike) game.press("u")
    else moves = turn.savedMoves
  }
  assert.ok(moves >= 1500, `only ${moves} moves saved`)
  assert.deepEqual(pointers(), before)
  while (game.turn.savedMoves) assert.deepEqual(game.press("u").messages, ["Undo successful!"])
  assert.deepEqual([game.turn.character, game.turn.shadow, game.turn.fear], [start.character, start.shadow, 0])
  assert.deepEqual(game.press("u").messages, ["Nothing to undo!"])
})

test("the copy kept for the slow replay ends where the real move did", () => {
  const game = play(11, 9, 9)
  for (const key of "wdsau") {
    game.press(key)
    const copy = game.before.clone()
    assert.equal(copy.run(), "waiting")
    assert.deepEqual([copy.registers, copy.pc, copy.output], [game.machine.registers, game.machine.pc, game.machine.output])
  }
})

test("walking into a wall costs nothing and saves nothing", () => {
  const game = play(5, 8, 8)
  while (game.turn.character[1] > 1) game.press("w")
  const { shadow, savedMoves } = game.turn
  const turn = game.press("w")
  assert.deepEqual(turn.messages, ["Invalid move! Can't move there."])
  assert.deepEqual([turn.shadow, turn.savedMoves], [shadow, savedMoves])
})

test("the candle needs the match, and lighting it ends the night at once", () => {
  let won = 0
  for (let seed = 1; seed <= 25; seed++) {
    const game = play(seed * 15485863, 9, 9)
    const { match, candle } = game.turn
    walkTo(game, match)
    if (game.turn.over) continue
    assert.ok(game.turn.hasMatch)
    walkTo(game, candle)
    if (!game.turn.candleLit) continue
    won++
    assert.ok(game.turn.over)
    assert.equal(game.turn.strike, null, "the shadow gets no last move")
    assert.ok(game.turn.fear < 100)
    assert.equal(game.turn.board[candle[1]][candle[0]], "@")
    assert.deepEqual(game.turn.ranking, [{ rank: 1, player: 1, fear: game.turn.fear }])
  }
  assert.ok(won > 15)
})

test("nobody wins when the shadows take everyone", () => {
  const game = play(3, 6, 6, 2)
  for (let i = 0; i < 2000 && !game.turn.over; i++) {
    if (game.turn.waitingForNextPlayer) game.press("\n")
    const avoid = game.turn.hasMatch ? game.turn.candle : game.turn.match
    const [x, y] = game.turn.character
    const steps = { w: [x, y - 1], a: [x - 1, y], s: [x, y + 1], d: [x + 1, y] }
    const free = Object.keys(steps).filter((k) => distance(steps[k], avoid) && Math.min(...steps[k]) > 0 && Math.max(...steps[k]) < 5)
    game.press(free[i % free.length])
  }
  assert.deepEqual(game.turn.ranking.map((r) => r.fear), [100, 100])
  assert.ok(game.turn.messages.includes("NO WINNER: The shadows took everyone!"))
  assert.deepEqual([game.turn.lost, game.turn.winners], [true, []])
})

test("players share one map and the leaderboard sorts by fear", () => {
  const game = play(2024, 9, 7, 3)
  const maps = []
  const scores = []
  while (!game.turn.over) {
    maps.push(String([game.turn.character, game.turn.match, game.turn.candle, game.turn.shadow]))
    const turnOf = game.turn.player
    if (turnOf === 2) for (let i = 0; i < 12 && game.turn.fear < 50; i++) game.press("wdsa"[i % 4])
    walkTo(game, game.turn.match)
    walkTo(game, game.turn.candle)
    scores.push(game.turn.fear)
    if (game.turn.waitingForNextPlayer) game.press("\n")
  }
  assert.equal(new Set(maps).size, 1)
  assert.deepEqual(game.turn.ranking.map((r) => r.fear), [...scores].sort((a, b) => a - b))
  for (const { player, fear } of game.turn.ranking) assert.equal(scores[player - 1], fear)
  const lowest = Math.min(...scores)
  assert.deepEqual([...game.turn.winners].sort(), [1, 2, 3].filter((p) => scores[p - 1] === lowest))
})

test("quitting ends the game without a win or a loss", () => {
  const game = play(5, 10, 8, 2)
  game.press("q")
  const { over, lost, candleLit, winners, ranking } = game.turn
  assert.deepEqual({ over, lost, candleLit, winners, ranking }, { over: true, lost: false, candleLit: false, winners: [], ranking: [] })
})

test("boards the program cannot hold are turned down", () => {
  const game = new ShadowGame(program, () => 9)
  game.send(0)
  assert.match(game.turn.printed, /Please enter 1 or more/)
  game.send(1, 4, 100, 8, 200, 8)
  assert.match(game.turn.printed, /smaller than 5/)
  assert.match(game.turn.printed, /larger than 99/)
  assert.deepEqual([game.turn.width, game.turn.height], [8, 8])
})
