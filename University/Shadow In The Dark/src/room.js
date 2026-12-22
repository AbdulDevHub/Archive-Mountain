/** Draws the room from the positions the assembly program keeps in memory. */

const EYES = `<g class="eyes"><path d="M31 38c6-1 12 2 15 8-7 2-13-1-15-8Z" /><path d="M69 38c-6-1-12 2-15 8 7 2 13-1 15-8Z" /></g>`

const SPRITES = {
  // A hooded figure with nothing under the hood
  character: `
    <path class="cloak" d="M50 8C33 8 26 23 27 38c1 12-9 28-13 52 12 7 60 7 72 0-4-24-14-40-13-52C74 23 67 8 50 8Z" />
    <path class="cloak-fold" d="M38 56c-3 12-6 24-7 37M62 56c3 12 6 24 7 37M50 60v34" />
    <path class="hood" d="M50 19c-10 0-14 9-14 18s6 16 14 16 14-7 14-16-4-18-14-18Z" />
    <path class="rim" d="M50 8c17 0 24 15 23 30-1 12 9 28 13 52" />
    <g class="held"><path class="stick" d="m75 66 8-20" /><path class="flame" d="M84 22c7 9 8 13 6 18-2 6-11 6-13 0-2-5 2-9 7-18Z" /></g>`,
  shadow: `
    <g class="wisps"><path d="M50 6c-8 6-20 4-27 15-6 10-3 18-9 27-7 10-8 22-4 38l9-13 5 19 8-17 7 20 9-18 8 19 7-19 10 16 3-19 10 13c5-17 3-29-4-39-6-9-3-19-10-28C67 9 58 12 50 6Z" /></g>
    <path class="body" d="M50 13c-16 0-27 13-27 29-9 6-13 18-10 34l9-10 3 17 9-13 7 17 9-15 9 15 7-17 9 13 3-17 9 10c3-16-1-28-10-34 0-16-11-29-27-29Z" />
    ${EYES}`,
  match: `
    <circle class="halo" cx="50" cy="50" r="44" />
    <path class="stick" d="M30 74 63 36" /><path class="head" d="M60 40c-3-6 0-13 7-15 5 4 5 12 0 16-2 2-5 2-7-1Z" />`,
  candle: `
    <circle class="halo" cx="50" cy="50" r="44" />
    <path class="dish" d="M24 80c0 9 52 9 52 0-8-5-44-5-52 0Z" />
    <path class="wax" d="M39 38c4-3 18-3 22 0v41c-4 4-18 4-22 0V38Zm0 6v14c0 4-4 4-4 0v-9c0-3 1-5 4-5Z" />
    <path class="wick" d="M50 38v-7" />
    <path class="flame" d="M50 6c9 11 10 16 8 21-3 7-13 7-16 0-2-5 0-10 8-21Z" />`,
}

/** The same "random" numbers every time, so a room keeps its look */
function seeded(seed) {
  let value = seed
  return () => (value = (value * 16807) % 2147483647) / 2147483647
}

const f = (n) => n.toFixed(2)

function floor(width, height, random) {
  let svg = ""
  for (let y = 1; y < height - 1; y++)
    for (let x = 1; x < width - 1; x++) {
      const jitter = () => 0.02 + random() * 0.05
      const [l, t, r, b] = [x + jitter(), y + jitter(), x + 1 - jitter(), y + 1 - jitter()]
      const light = 25 + random() * 6
      svg += `<path fill="oklch(${f(light)}% 0.016 285)" d="M${f(l + 0.05)} ${f(t)}L${f(r)} ${f(t + jitter())}L${f(r - 0.03)} ${f(b)}L${f(l)} ${f(b - jitter())}Z"/>`
      if (random() < 0.22) {
        const cx = x + 0.25 + random() * 0.3
        svg += `<path class="crack" d="M${f(cx)} ${f(t)}l${f(0.1 - random() * 0.2)} .24l${f(random() * 0.22)} .16l${f(-random() * 0.2)} .2"/>`
      }
    }
  return svg
}

/** Two thorny vines winding around each other, all the way round the wall */
function brambles(width, height, random) {
  const [w, h] = [width - 1, height - 1]
  const length = 2 * (w + h)
  const at = (s) => {
    const p = ((s % length) + length) % length
    if (p < w) return [0.5 + p, 0.5, 0, -1]
    if (p < w + h) return [0.5 + w, 0.5 + p - w, 1, 0]
    if (p < 2 * w + h) return [0.5 + w - (p - w - h), 0.5 + h, 0, 1]
    return [0.5, 0.5 + h - (p - 2 * w - h), -1, 0]
  }
  const waves = Math.round(length / 1.9)
  return [0, Math.PI].map((phase, vine) => {
    const point = (s) => {
      const [x, y, nx, ny] = at(s)
      const sway = 0.21 * Math.sin((s / length) * waves * 2 * Math.PI + phase)
      return [x + nx * sway, y + ny * sway]
    }
    let line = ""
    let thorns = ""
    const count = Math.round(length / 0.1)
    for (let i = 0; i < count; i++) line += `${i ? "L" : "M"}${point((i / count) * length).map(f).join(" ")}`
    for (let s = random() * 0.3; s < length; s += 0.26 + random() * 0.22) {
      const [ax, ay] = point(s - 0.05)
      const [bx, by] = point(s + 0.05)
      const side = random() < 0.5 ? 1 : -1
      const size = (1.4 + random() * 1.3) * side
      thorns += `M${f(ax)} ${f(ay)}L${f((ax + bx) / 2 - (by - ay) * size)} ${f((ay + by) / 2 + (bx - ax) * size)}L${f(bx)} ${f(by)}Z`
    }
    return `<g class="vine vine--${vine}"><path d="${line}Z"/><path class="thorns" d="${thorns}"/></g>`
  }).join("")
}

export class Room {
  constructor(element) {
    this.element = element
    this.size = null
    this.reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
  }

  /** Builds an empty room; does nothing if it already has this size */
  resize(width, height) {
    if (this.size === `${width}x${height}`) return
    this.size = `${width}x${height}`
    const random = seeded(width * 100 + height)
    this.element.parentElement.style.setProperty("--w", width)
    this.element.parentElement.style.setProperty("--h", height)
    // One pair of eyes per strip of the room, so no two overlap
    const pairs = Math.floor((width - 2) / 1.2)
    const eyes = Array.from({ length: pairs }, (_, i) => {
      const y = 1 + ((i * 0.618 + random() * 0.15) % 1) * (height - 3)
      return `<svg viewBox="0 0 100 100" style="--x:${f(1 + i * 1.2)};--y:${f(y)};--wait:${f(random() * 1.2)}s">${EYES}</svg>`
    }).join("")
    this.element.innerHTML = `
      <svg class="stone" viewBox="0 0 ${width} ${height}" aria-hidden="true">${floor(width, height, random)}${brambles(width, height, random)}</svg>
      <div class="dark"></div><div class="glow"></div>
      ${["match", "candle", "character", "shadow"].map((name) => `<div class="thing ${name}"><svg viewBox="0 0 100 100" aria-hidden="true">${SPRITES[name]}</svg></div>`).join("")}
      <div class="many-eyes" aria-hidden="true">${eyes}</div>`
    this.things = Object.fromEntries(["match", "candle", "character", "shadow"].map((name) => [name, this.element.querySelector(`.${name}`)]))
  }

  empty(width, height) {
    this.resize(width, height)
    this.element.className = "room room--empty"
    this.place(this.element, [(width - 1) / 2, (height - 1) / 2])
  }

  draw(turn) {
    this.resize(turn.width, turn.height)
    const { character, shadow, match, candle } = this.things
    const { lost } = turn
    this.attack?.cancel()
    this.element.className = `room${turn.hasMatch ? " room--match" : ""}${turn.candleLit ? " room--lit" : ""}${lost ? " room--lost" : ""}`
    this.place(this.element, turn.candleLit ? turn.candle : turn.character) // the middle of the light
    this.place(character, turn.character)
    this.place(match, turn.match)
    this.place(candle, turn.candle)
    if (turn.strike) this.strike(shadow, turn)
    this.place(shadow, turn.shadow)
  }

  place(element, [x, y]) {
    element.style.setProperty("--x", x)
    element.style.setProperty("--y", y)
  }

  /** The shadow reaches the player, then dissolves and comes back somewhere else */
  strike(shadow, turn) {
    if (this.reducedMotion.matches) return
    const at = ([x, y], scale) => `translate(${x * 100}%, ${y * 100}%) scale(${scale})`
    const near = turn.strike
    const lunge = near.map((v, axis) => v + (turn.character[axis] - v) * 0.35)
    this.attack = shadow.animate(
      [
        { transform: at(near, 1), opacity: 1 },
        { transform: at(lunge, 1.35), opacity: 1, offset: 0.35 },
        { transform: at(near, 1.7), opacity: 0, offset: 0.6 },
        { transform: at(turn.shadow, 0.5), opacity: 0, offset: 0.61 },
        { transform: at(turn.shadow, 1), opacity: 1 },
      ],
      { duration: 620, easing: "ease-out" },
    )
    this.element.classList.add("room--struck")
    clearTimeout(this.calm)
    this.calm = setTimeout(() => this.element.classList.remove("room--struck"), 450)
  }

  /** Which way to step to get closer to a click, or null for a click on the player */
  directionTo(event, [x, y]) {
    const box = this.element.getBoundingClientRect()
    const [w, h] = this.size.split("x")
    const dx = ((event.clientX - box.left) / box.width) * w - x - 0.5
    const dy = ((event.clientY - box.top) / box.height) * h - y - 0.5
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.5) return null
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "d" : "a"
    return dy > 0 ? "s" : "w"
  }
}

/** Says where things are, for people who cannot see the room */
export function describe(turn) {
  if (turn.candleLit) return "The candle is lit and the room is bright."
  const from = turn.character
  const where = ([x, y]) => {
    const parts = []
    if (x !== from[0]) parts.push(`${Math.abs(x - from[0])} ${x > from[0] ? "right" : "left"}`)
    if (y !== from[1]) parts.push(`${Math.abs(y - from[1])} ${y > from[1] ? "down" : "up"}`)
    return parts.join(" and ") || "on your tile"
  }
  const goal = turn.hasMatch ? "" : `Match: ${where(turn.match)}. `
  return `${goal}Candle: ${where(turn.candle)}. Shadow: ${where(turn.shadow)}. The walls are ${from[0] - 1} left, ${turn.width - 2 - from[0]} right, ${from[1] - 1} up and ${turn.height - 2 - from[1]} down.`
}
