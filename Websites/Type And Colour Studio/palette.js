/** Works out readable colours for any point on the map. Pure maths, no page. */
import { MOODS } from "./moods.js"

const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v))
const toLab = ([l, c, h]) => [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]
const toLch = ([l, a, b]) => [l, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360]

function linear([l, c, h]) {
  const [, a, b] = toLab([l, c, h])
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S]
}
const isOnScreen = (rgb) => rgb.every((v) => v > -0.0005 && v < 1.0005)

/** Screens can't show every colour: turn the colourfulness down until this one fits */
export function toScreen([l, c, h]) {
  l = clamp(l)
  if (isOnScreen(linear([l, c, h]))) return [l, c, h]
  let low = 0
  let high = c
  for (let i = 0; i < 14; i++) {
    const half = (low + high) / 2
    if (isOnScreen(linear([l, half, h]))) low = half
    else high = half
  }
  return [l, low, h]
}

export const toRgb = (color) => linear(toScreen(color)).map((v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * clamp(v) : 1.055 * clamp(v) ** (1 / 2.4) - 0.055)))
export const toHex = (color) => `#${toRgb(color).map((v) => v.toString(16).padStart(2, "0")).join("")}`

/** Measured on the final hex colour, so the number is what people really see */
const brightness = (color) => {
  const [r, g, b] = toRgb(color).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrast(one, two) {
  const [a, b] = [brightness(one), brightness(two)]
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

/** Makes a colour darker or lighter until it can be read on all the others */
export function readable(color, others, wanted) {
  const passes = (c) => others.every((other) => contrast(c, other) >= wanted)
  if (passes(color)) return color
  const isDarkBehind = others.reduce((sum, other) => sum + brightness(other), 0) / others.length < 0.18
  let [l, c, h] = color
  while (l > 0 && l < 1) {
    l = clamp(l + (isDarkBehind ? 0.01 : -0.01))
    if (passes([l, c, h])) return [l, c, h]
  }
  return isDarkBehind ? [1, 0, h] : [0, 0, h]
}

const POWER = 5
/** Blends the moods around a point. Close ones count far more, so each keeps its own ground. */
export function blend(x, y, role) {
  let total = 0
  const sum = [0, 0, 0]
  for (const mood of MOODS) {
    const weight = 1 / (Math.hypot(mood.x - x, mood.y - y) + 0.012) ** POWER
    toLab(mood[role]).forEach((v, i) => (sum[i] += v * weight))
    total += weight
  }
  return toLch(sum.map((v) => v / total))
}

/** Page colour for a point. Mid tones are pushed apart, since no text reads well on them. */
export function pageAt(x, y) {
  const [l, c, h] = blend(x, y, "page")
  return l > 0.36 && l < 0.8 ? [l < 0.58 ? 0.36 : 0.8, c, h] : [l, c, h]
}

/** The whole palette. `turn` moves every hue, `isFlipped` swaps light and dark. */
export function palette({ x, y, turn = 0, isFlipped = false }) {
  const turned = ([l, c, h]) => [l, c, (h + turn + 360) % 360]
  let page = turned(pageAt(x, y))
  let ink = turned(blend(x, y, "ink"))
  let main = turned(blend(x, y, "main"))
  let second = turned(blend(x, y, "second"))
  if (isFlipped) {
    const wasDark = page[0] < 0.5
    page = wasDark ? [0.955, Math.min(page[1], 0.03), page[2]] : [0.21, Math.min(page[1] * 0.7, 0.05), page[2]]
    ink = wasDark ? [0.24, 0.04, ink[2]] : [0.95, 0.015, ink[2]]
  }
  const isDark = page[0] < 0.5
  if (isDark) second = [Math.max(second[0], 0.66), second[1], second[2]]
  page = toScreen(page)
  const panel = toScreen(isDark ? [page[0] + 0.065, page[1], page[2]] : [Math.min(0.995, page[0] + 0.05), page[1] * 0.45, page[2]])
  const both = [page, panel]
  ink = toScreen(readable(ink, both, 7))
  main = toScreen(readable(main, both, 4.6))
  const soft = toScreen(readable([ink[0] * 0.72 + page[0] * 0.28, ink[1], ink[2]], both, 4.6))
  const line = toScreen([page[0] + (isDark ? 0.17 : -0.1), page[1], page[2]])
  /** Text on a filled button: a tinted white or a tinted black, whichever reads better */
  const on = (fill) => {
    const [light, dark] = [[0.99, 0.01, fill[2]], [0.18, Math.min(0.04, fill[1]), fill[2]]]
    return contrast(light, fill) >= contrast(dark, fill) ? light : dark
  }
  const onSecond = on(second)
  second = toScreen(readable(second, [onSecond], 4.6))
  return { page, panel, ink, soft, line, main, "on-main": on(main), second, "on-second": onSecond, isDark }
}
