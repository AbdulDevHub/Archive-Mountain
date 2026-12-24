import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import { test } from "node:test"
import { ROOMS } from "../rooms.js"

test("every room has a piece to hang and a full placard", () => {
  assert.equal(new Set(ROOMS.map((room) => room.id)).size, ROOMS.length)
  for (const room of ROOMS) {
    assert.ok(existsSync(new URL(room.picture ? `../${room.picture}` : `../exhibits/${room.id}.js`, import.meta.url)), room.id)
    for (const key of ["title", "from", "idea", "borrow", "avoid", room.picture ? "alt" : "recipe", "thumb", "wall", "frame"]) assert.ok(room[key], `${room.id} ${key}`)
  }
})

test("the snow room's effect is still where the page looks for it", () => {
  assert.ok(existsSync(new URL("../../../Effects/Snow Drift/snow-pile.js", import.meta.url)))
})
