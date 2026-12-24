import { isStill } from "./helpers.js"

const PAGES = [
  { word: "Boom", note: "One burst, very little text.", back: "#131424", ink: "#ffffff", rays: ["#f13024", "#ff8b3d", "#8f6bff"] },
  { word: "Hush", note: "The same page, a moment later.", back: "#d3261b", ink: "#ffffff", rays: ["#131424", "#ffd23f", "#ff7a5c"] },
  { word: "Again", note: "Three sheets, a tenth of a second apart.", back: "#ffd23f", ink: "#131424", rays: ["#4b3792", "#f13024", "#ffffff"] },
]

/** A burst of long thin triangles. The numbers only look random, so it is the same every time. */
function burst(colors, seed) {
  const random = (n) => {
    const v = Math.sin(n * 91.7 + seed * 47.3) * 43758.5453
    return v - Math.floor(v)
  }
  let rays = ""
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + random(i) * 0.12
    const far = 170 + random(i + 50) * 330
    const half = 0.018 + random(i + 100) * 0.05
    const near = 26 + random(i + 150) * 44
    const at = (angle, r) => `${(Math.cos(angle) * r).toFixed(1)} ${(Math.sin(angle) * r).toFixed(1)}`
    rays += `<path d="M${at(a, near)}L${at(a - half, far)}L${at(a + half, far * (0.8 + random(i + 200) * 0.2))}z" fill="${colors[i % 3]}"/>`
  }
  return `<svg class="wipe__burst" viewBox="-300 -300 600 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${rays}</svg>`
}

export default function mount(stage) {
  stage.innerHTML = `<div class="wipe__page" aria-live="polite"></div>
    <div class="wipe__sheets" aria-hidden="true"><i style="--i: 0"></i><i style="--i: 1"></i><i style="--i: 2"></i></div>
    <button type="button" class="wipe__button" aria-label="Turn the page">
      <svg viewBox="-60 -60 120 120" aria-hidden="true">
        <defs><path id="wipe-circle" d="M0 40a40 40 0 1 1 .1 0" /></defs>
        <circle r="58" />
        <g class="wipe__words"><text><textPath href="#wipe-circle" textLength="246">Turn The Page ✦ Turn The Page ✦</textPath></text></g>
        <path class="wipe__arrow" d="M-15 0h28M3-11 14 0 3 11" />
      </svg>
    </button>`
  const page = stage.querySelector(".wipe__page")
  const sheets = stage.querySelector(".wipe__sheets")
  let at = 0
  let isTurning = false
  const show = () => {
    const { word, note, back, ink, rays } = PAGES[at]
    page.style.cssText = `--back: ${back}; background: ${back}; color: ${ink}`
    page.innerHTML = `${burst(rays, at + 1)}<h3>${word}</h3><p>${note}</p>`
  }
  const next = () => {
    at = (at + 1) % PAGES.length
    show()
  }
  stage.querySelector("button").addEventListener("click", () => {
    if (isStill.matches) return next()
    if (isTurning) return
    isTurning = true
    sheets.classList.add("is-turning")
    setTimeout(next, 490)
    setTimeout(() => {
      sheets.classList.remove("is-turning")
      isTurning = false
    }, 1000)
  })
  show()
}
