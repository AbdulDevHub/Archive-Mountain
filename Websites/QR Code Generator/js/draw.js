/** Turns a grid of dark and light squares into SVG. No page code here, so it can be tested on its own. */

/** Quiet space around the code, in squares. Scanners need it. */
export const MARGIN = 4

const round = (n) => Math.round(n * 1000) / 1000

/** A rounded rectangle as path data */
function box(x, y, size, r) {
  const s = size - 2 * r
  const arc = (dx, dy) => (r ? `a${r} ${r} 0 0 1 ${dx} ${dy}` : "")
  return `M${round(x + r)} ${round(y)}h${round(s)}${arc(r, r)}v${round(s)}${arc(-r, r)}h${round(-s)}${arc(-r, -r)}v${round(-s)}${arc(r, -r)}z`
}

/** Size and corner of one square, then the corners of the three big eyes. Squares touch because strict scanners read fewer codes with gaps; the plain Squares shape is the safest. */
export const SHAPES = {
  squares: { name: "Squares", size: 1, corner: 0, eye: [0, 0, 0] },
  rounded: { name: "Rounded", size: 1, corner: 0.3, eye: [1.6, 1, 0.7] },
  dots: { name: "Dots", size: 1, corner: 0.5, eye: [3.5, 2.5, 1.5] },
}

/**
 * @param {number} count squares along one side
 * @param {(row: number, column: number) => boolean} isDark
 * @param {keyof typeof SHAPES} shape
 */
export function pathFor(count, isDark, shape) {
  const { size, corner, eye } = SHAPES[shape]
  const inEye = (row, column) => (row < 7 && column < 7) || (row < 7 && column >= count - 7) || (row >= count - 7 && column < 7)
  const gap = (1 - size) / 2
  let path = ""
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      if (isDark(row, column) && !inEye(row, column)) path += box(column + MARGIN + gap, row + MARGIN + gap, size, corner)
    }
  }
  // An eye is a ring (two boxes, filled even-odd) with a solid middle
  for (const [x, y] of [[0, 0], [count - 7, 0], [0, count - 7]]) {
    path += box(x + MARGIN, y + MARGIN, 7, eye[0]) + box(x + MARGIN + 1, y + MARGIN + 1, 5, eye[1]) + box(x + MARGIN + 2, y + MARGIN + 2, 3, eye[2])
  }
  return path
}

export function svgFor(count, path, colour, pixels) {
  const side = count + MARGIN * 2
  const size = pixels ? ` width="${pixels}" height="${pixels}"` : ""
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}"${size}><path fill="#fff" d="M0 0h${side}v${side}H0z"/><path fill="${colour}" fill-rule="evenodd" d="${path}"/></svg>`
}

/** Phones read this as "join this network". These five characters must be escaped. */
export function wifiText(ssid, password) {
  const safe = (text) => text.replace(/([\\;,:"])/g, "\\$1")
  return password ? `WIFI:T:WPA;S:${safe(ssid)};P:${safe(password)};;` : `WIFI:T:nopass;S:${safe(ssid)};;`
}
