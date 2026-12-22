const canvas = document.querySelector("canvas")
const ctx = canvas.getContext("2d")

const GAP = 22 // space between dots
const REACH = 120 // how far the pointer pushes
const PUSH = 5
const EASE = 0.08 // pull back to the dot's own place
const FRICTION = 0.82

const calm = matchMedia("(prefers-reduced-motion: reduce)")
const pointer = { x: -999, y: -999, used: false }
let width = 0
let height = 0
let dots = []

function setUp() {
  const ratio = Math.min(devicePixelRatio, 2)
  width = innerWidth
  height = innerHeight
  canvas.width = width * ratio
  canvas.height = height * ratio
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)

  dots = []
  for (let homeX = GAP / 2; homeX < width; homeX += GAP) {
    for (let homeY = GAP / 2; homeY < height; homeY += GAP) {
      dots.push({ homeX, homeY, x: homeX, y: homeY, vx: 0, vy: 0, size: 1 + Math.random() * 2.5 })
    }
  }
}

function moveDot(dot) {
  const dx = dot.x - pointer.x
  const dy = dot.y - pointer.y
  const distance = Math.hypot(dx, dy) || 1
  if (distance < REACH) {
    const force = (1 - distance / REACH) * PUSH
    dot.vx += (dx / distance) * force
    dot.vy += (dy / distance) * force
  }
  dot.vx = (dot.vx + (dot.homeX - dot.x) * EASE) * FRICTION
  dot.vy = (dot.vy + (dot.homeY - dot.y) * EASE) * FRICTION
  dot.x += dot.vx
  dot.y += dot.vy
}

function frame(time) {
  // Until someone joins in, an invisible pointer wanders through the field
  if (!pointer.used && !calm.matches) {
    pointer.x = width * (0.5 + 0.36 * Math.cos(time / 1700))
    pointer.y = height * (0.42 + 0.26 * Math.sin(time / 1100))
  }

  ctx.clearRect(0, 0, width, height)
  for (const dot of dots) {
    moveDot(dot)
    // Dots warm up from teal to coral the further they are pushed
    const moved = Math.min(Math.hypot(dot.x - dot.homeX, dot.y - dot.homeY) / 40, 1)
    ctx.fillStyle = `hsl(${172 - moved * 158} ${55 + moved * 35}% ${58 + moved * 10}%)`
    const size = dot.size + moved * 2.5
    ctx.fillRect(dot.x - size / 2, dot.y - size / 2, size, size)
  }
  requestAnimationFrame(frame)
}

function follow(event) {
  pointer.used = true
  pointer.x = event.clientX
  pointer.y = event.clientY
}
addEventListener("pointerdown", follow)
addEventListener("pointermove", follow)
// Let the field close again when the mouse leaves or the finger lifts
const release = () => { pointer.x = pointer.y = -999 }
document.documentElement.addEventListener("pointerleave", release)
addEventListener("pointercancel", release)
addEventListener("pointerup", (event) => { if (event.pointerType === "touch") release() })
addEventListener("resize", setUp)

setUp()
requestAnimationFrame(frame)
