import { clamp } from "./helpers.js"

const svg = (body) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 600">${body}</svg>`)}`
/** Four painted pictures to start with */
const PICTURES = [
  ["Mountain Lake", svg('<rect width="300" height="600" fill="#ffb27a"/><circle cx="205" cy="170" r="52" fill="#fff0c2"/><path d="M0 330 90 190l70 100 60-70 80 130v80H0z" fill="#c4587a"/><path d="M0 390l110-90 90 80 100-60v120H0z" fill="#7b3f76"/><path d="M0 420h300v180H0z" fill="#3d3a6b"/><path d="M40 460h110M120 500h140M30 545h90" stroke="#ffb27a" stroke-width="7" stroke-linecap="round"/>')],
  ["Lemons", svg(`<rect width="300" height="600" fill="#2f6fd6"/>${[[70, 110], [220, 190], [80, 300], [230, 400], [90, 510]].map(([x, y], i) => `<g transform="translate(${x} ${y}) rotate(${i * 50 - 30})"><ellipse rx="62" ry="44" fill="#ffd84a"/><path d="M58-8l22 8-22 8z" fill="#ffd84a"/><path d="M-60 0c-24-26-46-14-50 4 18 14 36 10 50-4z" fill="#3fa66a"/><path d="M-34-18c14-12 34-14 50-8" fill="none" stroke="#fff3b8" stroke-width="7" stroke-linecap="round"/></g>`).join("")}`)],
  ["Terrazzo", svg(`<rect width="300" height="600" fill="#f7e9e4"/>${Array.from({ length: 46 }, (_, i) => `<path d="M0-22 20-6 12 18-14 16-22-6z" transform="translate(${(i * 83) % 310} ${(i * 137) % 610}) rotate(${i * 47}) scale(${0.6 + ((i * 7) % 9) / 9})" fill="${["#e2674a", "#1f8a7a", "#f2b63d", "#33334d"][i % 4]}"/>`).join("")}`)],
  ["Pine Night", svg(`<rect width="300" height="600" fill="#12233f"/><circle cx="90" cy="120" r="38" fill="#f6efcf"/>${[[60, 600, 1.5], [150, 620, 2], [250, 600, 1.6], [105, 640, 1.2], [205, 640, 1.3]].map(([x, y, s], i) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-170-34-104h16l-28 44h18L-52 0H52L28-60h18l-28-44h16z" fill="${["#1f5a57", "#2b7a6b", "#1f5a57", "#3b9a7c", "#3b9a7c"][i]}"/>`).join("")}`)],
]

export default function mount(stage) {
  stage.innerHTML = `<div class="photo__case" role="img" aria-label="A phone case showing the picture you picked">
      <div class="photo__hole"><img alt="" draggable="false" /></div>
      <svg viewBox="0 0 200 400" aria-hidden="true">
        <rect x="4" y="4" width="192" height="392" rx="34" fill="none" stroke="#17202b" stroke-width="8"/>
        <rect x="9" y="9" width="182" height="382" rx="30" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
        <rect x="18" y="18" width="84" height="88" rx="24" fill="#17202b"/>
        ${[[42, 43], [42, 81], [79, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="#2b3a4b"/><circle cx="${x}" cy="${y}" r="8" fill="#0b1118"/><circle cx="${x - 3}" cy="${y - 3}" r="2.500" fill="#8fb4d6"/>`).join("")}
        <path d="M182 60v270" stroke="#fff" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/>
      </svg>
    </div>
    <div class="photo__side">
      <h3>Pick A Picture</h3>
      <div class="photo__choices">${PICTURES.map(([name, url], i) => `<button type="button" data-i="${i}" aria-pressed="false" aria-label="${name}" title="${name}"><img src="${url}" alt="" /></button>`).join("")}</div>
      <label class="photo__own"><input type="file" accept="image/*" /><span>Use Your Own</span></label>
      <label class="photo__size"><span>Size</span><input type="range" min="100" max="260" value="100" /></label>
      <p>Drag the picture to move it. It never leaves your computer.</p>
    </div>`
  const image = stage.querySelector(".photo__hole img")
  const hole = stage.querySelector(".photo__hole")
  const size = stage.querySelector('[type="range"]')
  const buttons = [...stage.querySelectorAll("[data-i]")]
  let own = ""
  const at = { x: 50, y: 50 }
  const place = () => (image.style.cssText = `width: ${size.value}%; height: ${size.value}%; left: ${(100 - size.value) * (at.x / 100)}%; top: ${(100 - size.value) * (at.y / 100)}%; object-position: ${at.x}% ${at.y}%`)
  const use = (url, i = -1) => {
    image.src = url
    Object.assign(at, { x: 50, y: 50 })
    size.value = 100
    buttons.forEach((button, n) => button.setAttribute("aria-pressed", String(n === i)))
    place()
  }
  buttons.forEach((button, i) => button.addEventListener("click", () => use(PICTURES[i][1], i)))
  size.addEventListener("input", place)

  const take = (file) => {
    if (!file?.type.startsWith("image/")) return
    if (own) URL.revokeObjectURL(own)
    own = URL.createObjectURL(file)
    use(own)
  }
  stage.querySelector('[type="file"]').addEventListener("change", (e) => {
    take(e.target.files[0])
    e.target.value = ""
  })
  stage.addEventListener("dragover", (e) => e.preventDefault())
  stage.addEventListener("drop", (e) => {
    e.preventDefault()
    take(e.dataTransfer.files[0])
  })
  hole.addEventListener("pointerdown", (e) => hole.setPointerCapture(e.pointerId))
  hole.addEventListener("pointermove", (e) => {
    if (!hole.hasPointerCapture(e.pointerId)) return
    at.x = clamp(at.x - (e.movementX / hole.clientWidth) * 100, 0, 100)
    at.y = clamp(at.y - (e.movementY / hole.clientHeight) * 100, 0, 100)
    place()
  })
  use(PICTURES[0][1], 0)
}
