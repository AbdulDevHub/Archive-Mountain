import { clamp, ease, isStill, loop, mix, shader } from "./helpers.js"
import { SHOE } from "./shoe.js"

/** The numbers match group() in shoe.js. Each part has the angle that shows it best. */
const PARTS = [
  { id: "upper", name: "Upper", turn: 0.5, lift: 0.26 },
  { id: "sole", name: "Sole", turn: 0.35, lift: 0.07 },
  { id: "laces", name: "Laces", turn: 0.75, lift: 0.72 },
]
const COLOURS = [
  ["Marigold", "#efbd48"],
  ["Tomato", "#cf3a27"],
  ["Rose", "#f0a3b8"],
  ["Cobalt", "#2f56d9"],
  ["Sky", "#8fc3ea"],
  ["Pine", "#1f6b4f"],
  ["Chalk", "#f5f3ee"],
  ["Black", "#1b1b1d"],
]
const SIZES = [7, 8, 9, 10, 11, 12]
const PRICE = 128
const INK = "#111111"
/** Height of the bar along the top, in pixels */
const BAR = 56

const bytes = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
/** The shader works with light, not with screen values */
const light = (hex) => bytes(hex).map((v) => v ** 2.2)
const chroma = (hex) => Math.max(...bytes(hex)) - Math.min(...bytes(hex))
const nameOf = (hex) => COLOURS.find(([, value]) => value === hex)?.[0] ?? hex.toUpperCase()

/** The accent is the colour of the part in hand. A white, grey or black part has none to lend, so ink steps in. */
const accentOf = (hex) => (chroma(hex) < 0.12 ? INK : hex)
/** Text on the accent: white or ink, whichever reads better */
function textOn(hex) {
  const [r, g, b] = light(hex)
  const bright = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return 1.05 / (bright + 0.05) > (bright + 0.05) / 0.0556 ? "#ffffff" : INK
}

const dots = (colours) => `<span class="studio__dots" aria-hidden="true">${PARTS.map(({ id }) => `<i style="background: ${colours[id]}"></i>`).join("")}</span>`

export default function mount(stage) {
  stage.innerHTML = `<canvas data-own-keys aria-label="A sneaker in 3D. Tap its upper, sole or laces to colour that part. Drag it, or use the arrow keys, to turn it."></canvas>
    <header class="studio__bar">
      <button type="button" class="studio__brand" aria-label="Kix Studio, back to the start">Kix Studio</button>
      <button type="button" class="studio__bag" aria-expanded="false" aria-label="Bag, empty">Bag <span>0</span></button>
    </header>
    <div class="studio__landing">
      <h3>Colour Every Part</h3>
      <p>One court shoe, three parts, any colour.</p>
      <button type="button" class="studio__go">Customize Now</button>
    </div>
    <div class="studio__tools">
      <div class="studio__glass studio__paint">
        <div role="group" aria-label="Part" class="studio__parts">${PARTS.map(({ id, name }) => `<button type="button" data-part="${id}"><i></i>${name}</button>`).join("")}</div>
        <p class="studio__label"><span>Colour</span> <b></b></p>
        <div role="group" aria-label="Colour" class="studio__colours">
          ${COLOURS.map(([name, hex]) => `<button type="button" data-colour="${hex}" aria-label="${name}" title="${name}" style="--dot: ${hex}"></button>`).join("")}
          <label title="Your own colour"><input type="color" aria-label="Your own colour" /></label>
        </div>
      </div>
      <div class="studio__glass studio__card">
        <p class="studio__name"><strong>Court Low</strong><span>$${PRICE}</span></p>
        <p class="studio__label"><span>Size</span></p>
        <div role="group" aria-label="Size" class="studio__sizes">${SIZES.map((size) => `<button type="button" data-size="${size}">${size}</button>`).join("")}</div>
        <button type="button" class="studio__add">Add To Bag</button>
      </div>
      <div class="studio__glass studio__pill"><span>Tap a part, or drag to turn</span><button type="button" class="studio__spin" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.600-5.900M18 2v4.500h-4.500" /></svg><span>Auto-Rotate</span></button></div>
    </div>
    <section class="studio__drawer" aria-label="Bag" inert>
      <header><h4>Your Bag</h4><button type="button" class="studio__close" aria-label="Close the bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button></header>
      <ul></ul>
      <p class="studio__total"></p>
    </section>
    <p class="studio__said" aria-live="polite"></p>`
  const $ = (selector) => stage.querySelector(selector)
  const canvas = $("canvas")
  const draw = shader(canvas, SHOE, 1.25)
  if (!draw) return void (stage.innerHTML = '<p class="exhibit__sorry">This piece needs WebGL, which this browser has switched off.</p>')
  const gl = canvas.getContext("webgl")
  const tools = $(".studio__tools")
  const own = $('[type="color"]')
  const drawer = $(".studio__drawer")
  const bagButton = $(".studio__bag")
  const add = $(".studio__add")
  const spin = $(".studio__spin")

  const colours = { upper: "#efbd48", sole: "#f5f3ee", laces: "#1b1b1d" }
  const bag = []
  let part = "upper"
  let size = 9
  let isStudio = false
  let isSpinning = false

  // ---------- What is picked ----------
  const press = (selector, isOn) => stage.querySelectorAll(selector).forEach((button) => button.setAttribute("aria-pressed", String(isOn(button.dataset))))
  function show() {
    const accent = accentOf(colours[part])
    stage.style.setProperty("--accent", accent)
    stage.style.setProperty("--on-accent", textOn(accent))
    press("[data-part]", ({ part: id }) => id === part)
    press("[data-colour]", ({ colour }) => colour === colours[part])
    press("[data-size]", (data) => Number(data.size) === size)
    for (const { id } of PARTS) $(`[data-part="${id}"] i`).style.background = colours[id]
    $(".studio__label b").textContent = nameOf(colours[part])
    own.value = colours[part]
    own.parentElement.classList.toggle("is-picked", !COLOURS.some(([, hex]) => hex === colours[part]))
    add.textContent = "Add To Bag"
  }
  function paint(hex) {
    colours[part] = hex
    show()
  }

  // ---------- The view ----------
  /** Where the visitor has turned the shoe to, and what is on screen now */
  const hand = { turn: -0.55, lift: 0.24 }
  const view = { ...hand, far: 9, x: 0, y: 0, glow: 0 }
  const shown = Object.fromEntries(PARTS.map(({ id }) => [id, light(colours[id])]))
  const glow = bytes(colours.upper)
  let lit = 0
  let litUntil = 0

  /** The same angle, reached by the shortest way round */
  const turnTo = (angle) => (hand.turn = angle + Math.round((hand.turn - angle) / (Math.PI * 2)) * Math.PI * 2)
  function choose(id, isFromShoe) {
    part = id
    const { turn, lift } = PARTS.find((one) => one.id === id)
    // A tap on the shoe means the part is in view already
    if (!isFromShoe) {
      turnTo(turn)
      hand.lift = lift
      setSpin(false)
    }
    lit = PARTS.findIndex((one) => one.id === id) + 1
    litUntil = performance.now() + 420
    show()
  }
  function setSpin(isOn) {
    isSpinning = isOn
    spin.setAttribute("aria-pressed", String(isOn))
  }
  function enter(isIn) {
    isStudio = isIn
    stage.classList.toggle("is-studio", isIn)
    $(".studio__landing").inert = isIn
    tools.inert = !isIn
    if (isIn) canvas.tabIndex = 0
    else canvas.removeAttribute("tabindex")
    setSpin(false)
  }

  const goal = () => {
    const width = canvas.clientWidth
    const height = canvas.clientHeight || 1
    // These two match the container queries in exhibits.css
    const isTall = width <= 480 && height >= 380
    const hasSheet = width <= 690
    if (!isStudio) return isTall ? { far: (6.4 * height) / width, x: 0, y: -0.22 } : { far: 7.4, x: (width / height) * 0.36, y: -0.1 }
    if (!hasSheet) return { far: 6.7, x: 0, y: 0.04 }
    // In a small frame the tools are a sheet along the bottom, and the shoe gets what is left between it and the bar
    const free = Math.max(80, height - tools.offsetHeight - BAR)
    // Seen from above it stands taller in the picture, so it steps back to stay clear of the bar and the sheet
    const back = 1 + Math.max(0, hand.lift - 0.3) * 0.8
    return { far: Math.max((6 * height) / width, (2.7 * height) / free) * back, x: 0, y: 1 - (2 * (BAR + free / 2)) / height }
  }
  const values = () => ({
    uStand: [Math.sin(view.turn) * Math.cos(view.lift) * view.far, Math.sin(view.lift) * view.far + 0.5, Math.cos(view.turn) * Math.cos(view.lift) * view.far],
    uLook: [0, 0.5, 0],
    uUpper: shown.upper,
    uSole: shown.sole,
    uLaces: shown.laces,
    uGlow: glow,
    uGlowing: view.glow,
    uShift: [view.x, view.y],
    uLit: lit,
    uPick: 0,
  })

  /** Which part is under a point of the screen: the same picture, one pixel of it, with part numbers for colours */
  function partAt(clientX, clientY) {
    const box = canvas.getBoundingClientRect()
    const x = Math.floor(((clientX - box.left) / box.width) * canvas.width)
    const y = Math.floor((1 - (clientY - box.top) / box.height) * canvas.height)
    const pixel = new Uint8Array(4)
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(x, y, 1, 1)
    draw({ ...values(), uPick: 1 })
    gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    gl.disable(gl.SCISSOR_TEST)
    drawn = ""
    return PARTS[pixel[0] - 1]?.id
  }

  let drawn = ""
  let pointer
  /** A mouse is over the canvas. A finger leaves no hover behind. */
  let isOver = false
  let isFirst = true
  const frames = loop((_, seconds) => {
    // Reduced motion stops the slow orbit, but not a turn the visitor asked for
    if (!grip && (isSpinning || (!isStudio && !isStill.matches))) hand.turn += seconds * (isStudio ? 0.5 : 0.28)
    const to = { ...hand, ...goal(), glow: clamp(chroma(colours[part]) * 1.8) }
    // About 0.45 seconds from the landing to the studio, quicker under a finger
    const step = isFirst || isStill.matches ? 1 : ease(7, seconds)
    for (const key in view) view[key] = mix(view[key], to[key], grip && (key === "turn" || key === "lift") ? 1 : step)
    for (const { id } of PARTS) light(colours[id]).forEach((v, i) => (shown[id][i] = mix(shown[id][i], v, isFirst ? 1 : ease(12, seconds))))
    bytes(colours[part]).forEach((v, i) => (glow[i] = mix(glow[i], v, step)))
    isFirst = false
    if (pointer) {
      const over = partAt(pointer.x, pointer.y)
      canvas.style.cursor = over ? "pointer" : isStudio ? "grab" : ""
      if (performance.now() > litUntil) lit = PARTS.findIndex(({ id }) => id === over) + 1
      pointer = undefined
    } else if (lit && performance.now() > litUntil && !isOver) lit = 0
    // Nothing moved, so the last picture still holds
    const next = values()
    const now = JSON.stringify([next, canvas.clientWidth, canvas.clientHeight, devicePixelRatio], (_key, v) => (typeof v === "number" ? Math.round(v * 2000) : v))
    if (now === drawn) return
    draw(next)
    drawn = now
  })

  // ---------- Hands on the shoe ----------
  let grip
  let isTap = false
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button) return
    isTap = false
    if (!drawer.inert) return
    grip = { x: e.clientX, y: e.clientY, turn: hand.turn, lift: hand.lift, isDrag: false }
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener("pointermove", (e) => {
    if (!grip) {
      if (e.pointerType === "mouse") pointer = { x: e.clientX, y: e.clientY }
      isOver = Boolean(pointer)
      return
    }
    const x = e.clientX - grip.x
    const y = e.clientY - grip.y
    if (!grip.isDrag && Math.hypot(x, y) < 6) return
    if (!grip.isDrag) setSpin(false)
    grip.isDrag = true
    canvas.style.cursor = "grabbing"
    hand.turn = grip.turn - x * 0.011
    // From the floor to straight above, never through it
    if (isStudio) hand.lift = clamp(grip.lift + y * 0.008, 0.03, 1.3)
  })
  canvas.addEventListener("pointerup", () => {
    isTap = Boolean(grip) && !grip.isDrag
    grip = undefined
  })
  // On the click, not before it: tools that wake up earlier would catch the same tap
  canvas.addEventListener("click", (e) => {
    if (!drawer.inert) return openBag(false)
    const id = isTap && partAt(e.clientX, e.clientY)
    if (!id) return
    if (!isStudio) enter(true)
    choose(id, true)
    stage.classList.add("is-found")
  })
  canvas.addEventListener("lostpointercapture", () => (grip = undefined))
  canvas.addEventListener("pointerleave", () => {
    pointer = undefined
    isOver = false
  })
  canvas.addEventListener("keydown", (e) => {
    const by = { ArrowLeft: [0.3, 0], ArrowRight: [-0.3, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[e.key]
    if (!by) return
    e.preventDefault()
    setSpin(false)
    hand.turn += by[0]
    hand.lift = clamp(hand.lift + by[1], 0.03, 1.3)
  })

  // ---------- The bag ----------
  function openBag(isOpen) {
    stage.classList.toggle("is-bagged", isOpen)
    drawer.inert = !isOpen
    $(".studio__landing").inert = isOpen || isStudio
    tools.inert = isOpen || !isStudio
    bagButton.setAttribute("aria-expanded", String(isOpen))
    ;(isOpen ? $(".studio__close") : bagButton).focus({ preventScroll: true })
  }
  function fillBag() {
    bagButton.setAttribute("aria-label", bag.length ? `Bag, ${bag.length} ${bag.length === 1 ? "pair" : "pairs"}` : "Bag, empty")
    bagButton.querySelector("span").textContent = bag.length
    $(".studio__drawer ul").innerHTML = bag
      .map(
        (pair, i) => `<li><button type="button" data-pair="${i}" aria-label="Put pair ${i + 1} back on the stage: ${PARTS.map(({ id, name }) => `${name} ${nameOf(pair.colours[id])}`).join(", ")}, size ${pair.size}">${dots(pair.colours)}<span><strong>Court Low</strong>Size ${pair.size}</span></button>
          <button type="button" data-remove="${i}">Remove</button></li>`,
      )
      .join("")
    $(".studio__total").innerHTML = bag.length ? `<span>Subtotal</span><strong>$${bag.length * PRICE}</strong>` : "Nothing in here yet. Add a pair and its colours are kept."
  }

  stage.addEventListener("click", (e) => {
    const button = e.target.closest("button")
    if (!button) return
    const { part: id, colour, size: wanted, pair, remove } = button.dataset
    if (id) choose(id)
    else if (colour) paint(colour)
    else if (wanted) {
      size = Number(wanted)
      show()
    } else if (pair) {
      Object.assign(colours, bag[pair].colours)
      size = bag[pair].size
      enter(true)
      show()
      openBag(false)
    } else if (remove) {
      bag.splice(remove, 1)
      fillBag()
      $(".studio__close").focus({ preventScroll: true })
    } else if (button === spin) setSpin(!isSpinning)
    else if (button === bagButton) openBag(drawer.inert)
    else if (button.matches(".studio__close")) openBag(false)
    else if (button.matches(".studio__go")) {
      enter(true)
      choose(part)
      $(`[data-part="${part}"]`).focus({ preventScroll: true })
    } else if (button.matches(".studio__brand")) {
      if (!drawer.inert) openBag(false)
      enter(false)
    } else if (button === add) {
      bag.push({ colours: { ...colours }, size })
      fillBag()
      add.textContent = "Added"
      $(".studio__said").textContent = `Added. ${bag.length} in the bag.`
      bagButton.classList.remove("is-bumped")
      void bagButton.offsetWidth // restart the bump on quick presses
      bagButton.classList.add("is-bumped")
      setTimeout(() => (add.textContent = "Add To Bag"), 1200)
    }
  })
  own.addEventListener("input", () => paint(own.value))
  stage.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || drawer.inert) return
    e.preventDefault()
    openBag(false)
  })

  fillBag()
  enter(false)
  show()

  return {
    ...frames,
    /** A long bag scrolls before the walk goes on */
    wheel(delta) {
      const list = stage.querySelector(".studio__drawer:not([inert]) ul")
      const before = list?.scrollTop
      list?.scrollBy({ top: delta, behavior: "instant" })
      return Boolean(list) && list.scrollTop !== before
    },
  }
}
