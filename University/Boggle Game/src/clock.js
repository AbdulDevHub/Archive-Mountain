/** The sand timer: how much sand is left, and the time in figures */
const $ = (id) => document.getElementById(id)

export const clockText = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`

/** `left` runs from 1 (all the sand on top) to 0 */
export function drawSand(left, running) {
  // The bulbs are wide at the caps and narrow in the middle, so the level isn't a straight line
  const top = 122 - 84 * left ** 0.6
  const bottom = 224 - 78 * (1 - left) ** 1.35
  const dip = running ? 7 * Math.min(1, left * 6) : 0
  $("sand-top").setAttribute("d", left > 0 ? `M20 ${top}Q70 ${top + dip * 2} 120 ${top}V130H20Z` : "")
  $("sand-bottom").setAttribute("d", left < 1 ? `M20 ${bottom + 10}Q70 ${bottom - 14} 120 ${bottom + 10}V230H20Z` : "")
  $("stream").style.display = running && left > 0 ? "" : "none"
}

export function flip() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  document.querySelector(".glass").animate([{ transform: "rotate(-172deg)" }, { transform: "rotate(8deg)" }], { duration: 800, easing: "cubic-bezier(0.3, 0.9, 0.3, 1)" })
}
