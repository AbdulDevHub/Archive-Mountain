import assert from "node:assert/strict"
import { test } from "node:test"
import { fontUrl, MOODS, nearest, pairUrl } from "../moods.js"
import { contrast, palette, toHex } from "../palette.js"

const spots = MOODS.map((mood) => [mood.x, mood.y])
for (let x = 0; x <= 1; x += 0.125) for (let y = 0; y <= 1; y += 0.125) spots.push([x, y])

test("every spot on the map gives readable colours, light or dark, at any hue", () => {
  for (const [x, y] of spots)
    for (const turn of [0, 120, -120])
      for (const isFlipped of [false, true]) {
        const p = palette({ x, y, turn, isFlipped })
        const where = `${x.toFixed(2)}, ${y.toFixed(2)}, turned ${turn}${isFlipped ? ", flipped" : ""}`
        for (const back of ["page", "panel"]) {
          assert.ok(contrast(p.ink, p[back]) >= 7, `ink on ${back} at ${where}`)
          assert.ok(contrast(p.soft, p[back]) >= 4.5, `soft on ${back} at ${where}`)
          assert.ok(contrast(p.main, p[back]) >= 4.5, `main on ${back} at ${where}`)
        }
        assert.ok(contrast(p["on-main"], p.main) >= 4.5, `text on main at ${where}`)
        assert.ok(contrast(p["on-second"], p.second) >= 4.5, `text on second at ${where}`)
      }
})

test("flipping swaps light and dark", () => {
  for (const [x, y] of spots) assert.notEqual(palette({ x, y }).isDark, palette({ x, y, isFlipped: true }).isDark)
})

test("standing on a mood gives that mood", () => {
  for (const mood of MOODS) {
    assert.equal(nearest(mood.x, mood.y), mood)
    assert.ok(Math.abs(palette(mood).page[0] - mood.page[0]) < 0.02, mood.name)
  }
})

test("colours match known values", () => {
  assert.equal(toHex([1, 0, 0]), "#ffffff")
  assert.equal(toHex([0.627955, 0.257683, 29.2339]), "#ff0000")
  assert.equal(contrast([1, 0, 0], [0, 0, 0]).toFixed(0), "21")
})

test("font addresses name each family once, with sorted weights", () => {
  assert.equal(pairUrl(["Space Grotesk", 700, "Space Grotesk"]), "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;700&display=swap")
  assert.ok(fontUrl([["Lora", [500]], ["Karla", [700, 400]]]).includes("family=Lora:wght@500&family=Karla:wght@400;700"))
})
