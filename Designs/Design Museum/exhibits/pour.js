import { clamp, ease, fit, loop, mix } from "./helpers.js"

const LEAF = '<svg class="pour__leaf" viewBox="0 0 120 200" aria-hidden="true"><path d="M60 200C-10 150-10 60 60 0c70 60 70 150 0 200z" fill="#2f8f63"/><path d="M60 200C130 150 130 60 60 0z" fill="#24744f"/><path d="M60 196V20M60 60 24 44M60 60l36-16M60 95 14 78M60 95l46-17M60 130 20 116M60 130l40-14" stroke="#7fd0a0" stroke-width="2.500" fill="none"/></svg>'

/** Fingers can't scroll here, because the page itself scrolls */
const HINT = matchMedia("(hover: none)").matches ? "Slide to pour" : "Scroll here to pour"

export default function mount(stage) {
  stage.innerHTML = `<h3>Peach Tea</h3><canvas aria-hidden="true"></canvas>${LEAF}${LEAF}
    <p class="pour__hint">${HINT}</p>
    <label class="pour__slider"><span>Pour</span><input type="range" min="0" max="100" value="0" /></label>`
  const canvas = stage.querySelector("canvas")
  const slider = stage.querySelector("input")
  const hint = stage.querySelector(".pour__hint")
  const pen = canvas.getContext("2d")
  let wanted = 0
  let level = 0
  /** How hard it is pouring, and how much the top still rocks */
  let flow = 0
  let rock = 0
  const bubbles = Array.from({ length: 26 }, (_, i) => ({ x: ((i * 37) % 100) / 100, y: ((i * 61) % 100) / 100, r: 1.5 + (i % 4) }))

  function set(value) {
    wanted = clamp(value)
    slider.value = Math.round(wanted * 100)
    hint.textContent = wanted >= 1 ? "Full" : wanted > 0 ? `${Math.round(wanted * 100)}% poured` : HINT
  }
  slider.addEventListener("input", () => set(slider.value / 100))

  function lemon(x, y, r, turn) {
    pen.save()
    pen.translate(x, y)
    pen.rotate(turn)
    const circle = (size, color) => {
      pen.beginPath()
      pen.arc(0, 0, size, 0, 7)
      pen.fillStyle = color
      pen.fill()
    }
    circle(r, "#ffc42e")
    circle(r * 0.88, "#fff6cf")
    pen.fillStyle = "#ffd84a"
    for (let i = 0; i < 8; i++) {
      pen.rotate(Math.PI / 4)
      pen.beginPath()
      pen.moveTo(0, -r * 0.08)
      pen.arc(0, 0, r * 0.78, -Math.PI / 2 - 0.33, -Math.PI / 2 + 0.33)
      pen.fill()
    }
    pen.restore()
  }

  const frames = loop((time, seconds) => {
    const before = level
    level = mix(level, wanted, ease(5, seconds))
    const speed = seconds ? (level - before) / seconds : 0
    flow = mix(flow, clamp(speed * 3), ease(10, seconds))
    rock = Math.max(rock * Math.exp(-1.6 * seconds), clamp(Math.abs(speed) * 2.2))
    stage.style.setProperty("--pour", level.toFixed(4))

    const ratio = fit(canvas)
    const w = canvas.width / ratio
    const h = canvas.height / ratio
    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    pen.clearRect(0, 0, w, h)
    const tall = Math.min(h * 0.68, w * 0.95)
    const top = h * 0.93 - tall
    const base = top + tall
    const cx = w / 2
    const half = (y) => mix(tall * 0.35, tall * 0.26, (y - top) / tall)
    const floor = base - tall * 0.07
    const surface = mix(floor, top + tall * 0.13, level)
    const wave = (x) => surface + Math.sin(x * 0.045 + time * 7) * rock * 7 + Math.sin(x * 0.02 - time * 4) * rock * 5

    const glass = (y, inset = 0) => {
      pen.beginPath()
      pen.moveTo(cx - half(y) + inset, y)
      pen.lineTo(cx - half(base) + inset, base - 14 - inset)
      pen.quadraticCurveTo(cx - half(base) + inset + 2, base - inset, cx - half(base) + 16 + inset, base - inset)
      pen.lineTo(cx + half(base) - 16 - inset, base - inset)
      pen.quadraticCurveTo(cx + half(base) - inset - 2, base - inset, cx + half(base) - inset, base - 14 - inset)
      pen.lineTo(cx + half(y) - inset, y)
    }

    // The stream falls behind the front of the glass
    if (flow > 0.02) {
      const thick = 3 + flow * tall * 0.035
      pen.fillStyle = "#f4a94e"
      pen.beginPath()
      pen.moveTo(cx - thick * 1.3, 0)
      pen.quadraticCurveTo(cx - thick + Math.sin(time * 9) * 2, surface / 2, cx - thick, surface + 6)
      pen.lineTo(cx + thick, surface + 6)
      pen.quadraticCurveTo(cx + thick + Math.sin(time * 9 + 1) * 2, surface / 2, cx + thick * 1.3, 0)
      pen.fill()
    }

    if (level > 0.004) {
      pen.save()
      glass(top, 7)
      pen.closePath()
      pen.clip()
      const tea = pen.createLinearGradient(0, surface, 0, base)
      tea.addColorStop(0, "#ffc062")
      tea.addColorStop(0.55, "#f0913a")
      tea.addColorStop(1, "#cf5f2a")
      pen.fillStyle = tea
      pen.beginPath()
      pen.moveTo(0, h)
      for (let x = cx - tall * 0.4; x <= cx + tall * 0.4; x += 6) pen.lineTo(x, wave(x))
      pen.lineTo(w, h)
      pen.fill()
      pen.fillStyle = "rgb(255 255 255 / 0.4)"
      for (const b of bubbles) {
        const y = floor - ((b.y + time * 0.06 * (1 + rock * 3)) % 1) * (floor - surface)
        pen.beginPath()
        pen.arc(cx + (b.x - 0.5) * tall * 0.5, y, b.r, 0, 7)
        pen.fill()
      }
      // Ice floats up with the tea
      const cube = tall * 0.145
      for (const [i, x] of [-0.13, 0.05, 0.17].entries()) {
        const sit = Math.min(floor - cube * 0.45, surface + cube * (0.34 + i * 0.12))
        pen.save()
        pen.translate(cx + x * tall, sit + Math.sin(time * 1.7 + i * 2) * (1 + rock * 5))
        pen.rotate(0.35 - i * 0.4 + Math.sin(time * 1.1 + i) * 0.05)
        pen.fillStyle = "rgb(255 255 255 / 0.42)"
        pen.strokeStyle = "rgb(255 255 255 / 0.75)"
        pen.lineWidth = 2
        pen.beginPath()
        pen.roundRect(-cube / 2, -cube / 2, cube, cube, 7)
        pen.fill()
        pen.stroke()
        pen.restore()
      }
      pen.restore()
    }

    const slice = clamp((level - 0.8) * 6)
    if (slice > 0) lemon(cx + half(top) * 0.98, mix(top - tall * 0.5, top + tall * 0.02, 1 - (1 - slice) ** 3), tall * 0.15, slice * 2)

    glass(top)
    pen.fillStyle = "rgb(255 255 255 / 0.1)"
    pen.fill()
    pen.strokeStyle = "rgb(255 255 255 / 0.85)"
    pen.lineWidth = 3.5
    pen.lineCap = "round"
    pen.stroke()
    pen.beginPath()
    pen.moveTo(cx - half(top) + 16, top + tall * 0.1)
    pen.lineTo(cx - half(base) + 13, base - tall * 0.25)
    pen.strokeStyle = "rgb(255 255 255 / 0.4)"
    pen.lineWidth = 7
    pen.stroke()
  })
  return {
    ...frames,
    wheel(by) {
      if ((by > 0 && wanted >= 1) || (by < 0 && wanted <= 0)) return false
      set(wanted + by / 1400)
      return true
    },
  }
}
