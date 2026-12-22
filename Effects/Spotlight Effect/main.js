// Star positions are 0 to 100 inside each constellation's own box; lines join stars by index.
const CONSTELLATIONS = [
  { name: "Orion", stars: [[28, 8], [70, 12], [40, 46], [50, 49], [60, 52], [34, 92], [76, 88]], lines: [[0, 1, 4, 6, 5, 2, 0], [2, 3, 4]] },
  { name: "The Big Dipper", stars: [[2, 22], [22, 26], [38, 38], [54, 50], [60, 76], [92, 74], [96, 44]], lines: [[0, 1, 2, 3, 4, 5, 6, 3]] },
  { name: "Cassiopeia", stars: [[4, 28], [26, 70], [48, 38], [72, 78], [96, 24]], lines: [[0, 1, 2, 3, 4]] },
  { name: "Cygnus", stars: [[50, 4], [50, 34], [48, 66], [46, 97], [18, 20], [84, 48], [2, 8]], lines: [[0, 1, 2, 3], [6, 4, 1, 5]] },
  { name: "Leo", stars: [[30, 86], [28, 60], [36, 42], [28, 24], [14, 14], [6, 26], [74, 44], [96, 68], [74, 72]], lines: [[5, 4, 3, 2, 1, 0, 8, 7, 6, 2], [6, 8]] },
  { name: "Scorpius", stars: [[86, 4], [92, 18], [90, 32], [72, 26], [62, 36], [54, 50], [50, 68], [40, 86], [22, 92], [8, 80], [12, 66]], lines: [[0, 1, 2], [1, 3, 4, 5, 6, 7, 8, 9, 10]] },
  { name: "Lyra", stars: [[42, 6], [58, 22], [38, 28], [46, 90], [66, 82]], lines: [[0, 1, 2, 0], [2, 3, 4, 1]] },
  { name: "Gemini", stars: [[22, 6], [58, 2], [26, 32], [60, 28], [28, 62], [66, 58], [12, 92], [38, 94], [58, 92], [86, 84]], lines: [[0, 2, 4, 6], [4, 7], [1, 3, 5, 8], [5, 9], [2, 3]] },
]

const chart = document.getElementById("chart")
const canvas = document.getElementById("stars")
const still = matchMedia("(prefers-reduced-motion: reduce)")
const light = { x: 0, y: 0 }
const target = { x: 0, y: 0 }
const found = new Set()
let centres = []
let radius = 0
let lastInput = -Infinity

// The same "random" sky on every visit
let seed = 7
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

function layout() {
  const width = innerWidth
  const height = innerHeight
  const columns = width > height ? 4 : 2
  const rows = CONSTELLATIONS.length / columns
  const cell = { w: width / columns, h: (height - 110) / rows }
  const side = Math.min(cell.w * 0.62, cell.h * 0.62)
  radius = Math.max(120, Math.min(width, height) * 0.24)
  chart.style.setProperty("--r", `${radius}px`)
  chart.setAttribute("viewBox", `0 0 ${width} ${height}`)

  seed = 7
  centres = []
  const starsOnMap = []
  chart.innerHTML = CONSTELLATIONS.map(({ name, stars, lines }, i) => {
    const left = (i % columns) * cell.w + (cell.w - side) * (0.3 + random() * 0.4)
    const top = Math.floor(i / columns) * cell.h + (cell.h - side) * (0.2 + random() * 0.3)
    const at = ([x, y]) => [left + (x / 100) * side, top + (y / 100) * side]
    centres.push(at([50, 50]))
    const points = stars.map(at)
    starsOnMap.push(...points)
    const path = lines.map((line) => "M" + line.map((n) => points[n].map((v) => v.toFixed(1)).join(" ")).join("L")).join("")
    return `<path d="${path}"/>${points.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6"/>`).join("")}
      <text x="${(left + side / 2).toFixed(1)}" y="${(top + side + 26).toFixed(1)}">${name}</text>`
  }).join("")

  const ratio = Math.min(devicePixelRatio, 2)
  canvas.width = width * ratio
  canvas.height = height * ratio
  const ctx = canvas.getContext("2d")
  ctx.scale(ratio, ratio)
  const star = (x, y, size, alpha) => {
    ctx.fillStyle = `oklch(0.95 0.03 ${random() > 0.75 ? 70 : 260} / ${alpha})`
    ctx.beginPath()
    ctx.arc(x, y, size, 0, 7)
    ctx.fill()
  }
  for (let i = 0; i < (width * height) / 2600; i++) star(random() * width, random() * height, 0.4 + random() ** 3 * 1.5, 0.2 + random() * 0.55)
  for (const [x, y] of starsOnMap) star(x, y, 1.8, 0.85)
}

function check() {
  centres.forEach(([x, y], i) => {
    if (!found.has(i) && Math.hypot(x - light.x, y - light.y) < radius * 0.6) {
      found.add(i)
      const left = CONSTELLATIONS.length - found.size
      document.getElementById("found").textContent = left ? `${CONSTELLATIONS[i].name} found. ${left} to go.` : "You found all eight."
    }
  })
}

function frame(now) {
  const idle = now - lastInput > 3000
  if (idle && !still.matches) {
    target.x = innerWidth * (0.5 + 0.36 * Math.sin(now / 2600 + 4))
    target.y = innerHeight * (0.42 + 0.26 * Math.sin(now / 1900))
  }
  const follow = still.matches ? 1 : 0.14
  light.x += (target.x - light.x) * follow
  light.y += (target.y - light.y) * follow
  chart.style.setProperty("--x", `${light.x}px`)
  chart.style.setProperty("--y", `${light.y}px`)
  if (!idle) check() // only finds made by you count
  requestAnimationFrame(frame)
}

function aim(x, y) {
  target.x = Math.max(0, Math.min(innerWidth, x))
  target.y = Math.max(0, Math.min(innerHeight, y))
  lastInput = performance.now()
}
addEventListener("pointermove", (event) => aim(event.clientX, event.clientY))
addEventListener("pointerdown", (event) => aim(event.clientX, event.clientY))
addEventListener("keydown", (event) => {
  const [dx, dy] = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[event.key] ?? [0, 0]
  if (dx || dy) aim(target.x + dx, target.y + dy)
})
addEventListener("resize", layout)

layout()
light.x = target.x = centres[0][0]
light.y = target.y = centres[0][1]
requestAnimationFrame(frame)
