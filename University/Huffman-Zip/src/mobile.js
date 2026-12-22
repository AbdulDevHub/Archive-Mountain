import { codesFrom } from "./huffman.js"

/**
 * Draws a Huffman tree as a hanging mobile: each arm is a fork, left for 0 and right for 1, and each
 * disc is a byte value. Common values are big and hang high, so the way down to them is short.
 */

const NAMES = { 9: "Tab", 10: "New line", 13: "Return", 32: "Space" }
const SIGNS = { 9: "⇥", 10: "↵", 13: "⏎", 32: "␣" }
const plain = (value) => value > 32 && value < 127
export const nameOf = (value) => NAMES[value] ?? (plain(value) ? String.fromCharCode(value) : `Byte ${value}`)
export const signOf = (value) => SIGNS[value] ?? (plain(value) ? String.fromCharCode(value) : value.toString(16).toUpperCase().padStart(2, "0"))

/** 1 for the shortest codes to 4 for the longest: the four colours of the discs */
export function shade(length, codes) {
  const [short, long] = [codes[0].length, codes.at(-1).length]
  return short === long ? 1 : 1 + Math.min(3, Math.floor((4 * (length - short)) / (long - short + 1)))
}

const escape = (text) => text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])
const calm = matchMedia("(prefers-reduced-motion: reduce)")

function layout(counts, lengths) {
  const codes = codesFrom(lengths)
  const many = codes.length > 48
  const most = Math.max(...counts)
  const [small, big, gap] = many ? [5, 30, 2] : [13, 38, 7]
  const nodes = new Map()
  let x = 0
  // In order of their bits, the discs sit side by side from left to right
  for (const { value, length, bits } of [...codes].sort((a, b) => (a.bits < b.bits ? -1 : 1))) {
    const r = Math.max(small, big * Math.sqrt(counts[value] / most))
    nodes.set(bits, { key: `v${value}`, value, bits, r, x: x + r, shade: shade(length, codes), count: counts[value] })
    x += 2 * r + gap
    for (let end = 0; end < length; end++) if (!nodes.has(bits.slice(0, end))) nodes.set(bits.slice(0, end), { key: `f${bits.slice(0, end)}`, bits: bits.slice(0, end) })
  }
  const width = Math.max(x - gap, 1)
  const deepest = codes.at(-1).length
  const step = many ? Math.max(60, (width * 0.5) / deepest) : 64
  for (const node of [...nodes.values()].sort((a, b) => b.bits.length - a.bits.length)) {
    node.y = node.bits.length * step
    if (node.r) continue
    const [left, right] = [nodes.get(`${node.bits}0`), nodes.get(`${node.bits}1`)]
    node.x = right ? (left.x + right.x) / 2 : left.x
  }
  const height = Math.max(...[...nodes.values()].map((n) => n.y + (n.r ? 2 * n.r : 0)))
  return { nodes, width, height, many }
}

function draw({ nodes, width, height, many }, scale) {
  const wires = []
  const discs = []
  const [drop, lift] = many ? [22, 14] : [15, 7]
  for (const node of nodes.values()) {
    if (node.r) {
      const sign = signOf(node.value)
      const label = node.r * scale > 7 ? `<text y="${node.r}" font-size="${node.r * (sign.length > 1 ? 0.85 : 1.15)}">${escape(sign)}</text>` : ""
      discs.push(`<g class="disc s${node.shade}" data-bits="${node.bits}" transform="translate(${node.x.toFixed(1)} ${node.y.toFixed(1)})"><circle cy="${node.r}" r="${node.r}"/>${label}</g>`)
      continue
    }
    const middle = node.y + (drop - lift) / 2
    if (!node.bits) wires.push(`<path data-to="" d="M${node.x} -70V${middle}"/>`)
    for (const bit of "01") {
      const child = nodes.get(node.bits + bit)
      if (!child) continue
      const end = child.r ? child.y + 1 : child.y + (drop - lift) / 2
      const turn = (node.x + child.x) / 2
      wires.push(`<path data-to="${child.bits}" d="M${node.x.toFixed(1)} ${middle.toFixed(1)}Q${turn.toFixed(1)} ${middle.toFixed(1)} ${child.x.toFixed(1)} ${(node.y + drop).toFixed(1)}V${end.toFixed(1)}"/>`)
      if (!many) wires.push(`<text class="bit" data-to="${child.bits}" x="${turn.toFixed(1)}" y="${(middle - 5).toFixed(1)}">${bit}</text>`)
    }
  }
  const pad = 8
  return `<svg viewBox="${-pad} -40 ${width + 2 * pad} ${height + 48}" aria-hidden="true">${wires.join("")}${discs.join("")}</svg>`
}

export class Mobile {
  /** `onPoint` hears which disc is pointed at: its bits, or null */
  constructor(element, onPoint) {
    Object.assign(this, { element, at: new Map() })
    const point = (e) => onPoint(e.target.closest?.(".disc")?.dataset.bits ?? null)
    element.addEventListener("pointerover", (e) => e.pointerType === "mouse" && point(e))
    element.addEventListener("pointerleave", () => onPoint(null))
    element.addEventListener("click", point)
  }

  show(counts, lengths) {
    cancelAnimationFrame(this.frame)
    if (!lengths.some(Boolean)) {
      this.at = new Map()
      this.element.innerHTML = ""
      return
    }
    const next = layout(counts, lengths)
    const room = this.element.clientWidth
    const natural = next.width + 16
    // Small trees keep their size, big ones shrink to fit, but never until the letters are unreadable
    const width = next.many ? room : Math.min(natural * 1.25, Math.max(room, natural * 0.72))
    const scale = width / natural
    const paint = (nodes) => {
      this.element.innerHTML = draw({ ...next, nodes }, scale)
      this.element.firstChild.style.width = `${width}px`
      this.point(this.pointed)
    }
    const from = this.at
    this.at = new Map([...next.nodes.values()].map((n) => [n.key, n]))
    if (calm.matches || next.many || !from.size) return paint(next.nodes)

    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, now - start) / 320)
      const ease = 1 - (1 - t) ** 3
      const mix = (a, b) => a + (b - a) * ease
      paint(
        new Map(
          [...next.nodes].map(([bits, n]) => {
            const old = from.get(n.key) ?? { x: n.x, y: n.y - 30, r: 1 }
            return [bits, { ...n, x: mix(old.x, n.x), y: mix(old.y, n.y), r: n.r && mix(old.r ?? 1, n.r) }]
          }),
        ),
      )
      if (t < 1) this.frame = requestAnimationFrame(tick)
    }
    tick(start)
  }

  /** Lights up the way from the top to one disc */
  point(bits) {
    this.pointed = bits
    this.element.classList.toggle("pointing", bits != null)
    for (const part of this.element.querySelectorAll("[data-to], [data-bits]")) part.classList.toggle("on", bits != null && bits.startsWith(part.dataset.to ?? "-") || part.dataset.bits === bits)
  }
}
