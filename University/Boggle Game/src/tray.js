import { neighbours, spell } from "./board.js"

/** Where each face of a cube sits, and the turn that brings it to the front */
const FACES = ["", "rotateY(180deg)", "rotateY(90deg)", "rotateY(-90deg)", "rotateX(90deg)", "rotateX(-90deg)"]
const TURNS = [[0, 0], [0, 180], [0, -90], [0, 90], [-90, 0], [90, 0]]
const pose = ([x, y], z = 0) => `translateZ(calc(var(--die) / -2)) rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg)`
const calm = matchMedia("(prefers-reduced-motion: reduce)")

/**
 * The tray of dice. It draws the dice and the line across them, and turns dragging and tapping
 * into a list of tiles. It knows nothing about words.
 */
export class Tray {
  constructor(element, { onPath, onSubmit }) {
    Object.assign(this, { element, onPath, onSubmit, path: [], enabled: false })
    element.innerHTML = `<div class="grid"></div>`
    this.grid = element.firstChild
    this.grid.addEventListener("pointerdown", (e) => this.press(e))
    this.grid.addEventListener("pointermove", (e) => this.drag(e))
    this.grid.addEventListener("pointerup", () => this.release())
    this.grid.addEventListener("pointercancel", () => {
      this.dragging = null
      this.setPath([])
    })
    // Space, Enter and screen readers click without a pointer; pointers are handled above
    this.grid.addEventListener("click", (e) => {
      const at = this.dice.indexOf(e.target.closest(".die"))
      if (at >= 0 && this.enabled && !e.detail && !e.pointerType) this.tap(at)
    })
    this.grid.addEventListener("keydown", (e) => {
      const at = this.dice.indexOf(e.target)
      if (at < 0 || !this.enabled) return
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -this.size, ArrowDown: this.size }[e.key]
      if (step && this.dice[at + step]) {
        e.preventDefault()
        this.dice[at + step].focus()
      }
    })
  }

  /** Puts dice in the tray. A roll is [{ die, face }]: six letters and the one on top */
  place(roll) {
    this.size = Math.sqrt(roll.length)
    this.near = neighbours(this.size)
    this.roll = roll
    this.element.style.setProperty("--n", this.size)
    this.grid.innerHTML =
      roll
        .map(({ die, face }, i) => {
          const faces = [...die].map((letter, f) => `<span class="face${f === face ? " up" : ""}" style="transform:${FACES[f]} translateZ(calc(var(--die) / 2))"><i>${letter === "Q" ? "Qu" : letter}</i></span>`)
          return `<button type="button" class="die" tabindex="${i ? -1 : 0}" aria-label="${spell(die[face])}, row ${Math.floor(i / this.size) + 1}, column ${(i % this.size) + 1}"><span class="cube" style="transform:${pose(TURNS[face])}" aria-hidden="true">${faces.join("")}</span></button>`
        })
        .join("") + `<svg class="line" viewBox="0 0 ${this.size} ${this.size}" aria-hidden="true"></svg>`
    this.dice = [...this.grid.querySelectorAll(".die")]
    this.line = this.grid.querySelector(".line")
    this.setPath([], { quiet: true })
  }

  /** Shakes new dice into the tray and resolves once they have settled */
  async shake(roll) {
    this.place(roll)
    if (calm.matches) return
    const shaking = (this.shaking = {})
    this.element.classList.add("shaking")
    const any = (range) => (Math.random() - 0.5) * range
    this.element.animate([0, -1.6, 1.4, -1.2, 0.8, 0].map((turn, i) => ({ transform: `rotate(${turn}deg) translate(${i % 2 ? -5 : i ? 5 : 0}px, ${any(6)}px)` })), { duration: 700 })
    await Promise.all(
      this.dice.map((die, i) => {
        const cube = die.firstChild
        const [x, y] = TURNS[roll[i].face]
        const duration = 850 + Math.random() * 550
        const away = () => `translate(${any(70)}%, ${any(70)}%) translateZ(${20 + Math.random() * 60}px)`
        die.animate([{ transform: away() }, { transform: away(), offset: 0.3 }, { transform: away(), offset: 0.55 }, { transform: "translate(0%, 0%) translateZ(0px)" }], { duration, easing: "ease-out" })
        const spin = [x + 360 * (Math.random() < 0.5 ? 2 : -2) + any(180), y + 360 * (Math.random() < 0.5 ? 1 : -1) + any(180)]
        return cube.animate([{ transform: pose(spin, any(360)) }, { transform: pose([x, y]) }], { duration, easing: "cubic-bezier(0.2, 0.7, 0.25, 1)" }).finished
      }),
    ).catch(() => {}) // replaced by a newer shake
    if (this.shaking === shaking) this.element.classList.remove("shaking")
  }

  /** Lights up tiles. `tone` is "good" or "bad" once a word has been judged */
  show(path, tone = "") {
    this.element.dataset.tone = tone
    this.dice.forEach((die, i) => {
      die.classList.toggle("picked", path.includes(i))
      die.setAttribute("aria-pressed", path.includes(i))
    })
    const centre = (i) => [(i % this.size) + 0.5, Math.floor(i / this.size) + 0.5]
    this.line.innerHTML = path
      .slice(1)
      .map((to, i) => {
        const [[ax, ay], [bx, by]] = [centre(path[i]), centre(to)]
        const gap = 0.33 / Math.hypot(bx - ax, by - ay) // stop at the circles, so no letter is covered
        const [dx, dy] = [(bx - ax) * gap, (by - ay) * gap]
        return `<path d="M${ax + dx} ${ay + dy}L${bx - dx} ${by - dy}"/>`
      })
      .join("")
  }

  setPath(path, { quiet = false } = {}) {
    this.path = path
    this.show(path)
    if (!quiet) this.onPath(path)
  }

  /** The tile under the pointer. While dragging, only its middle counts, so diagonals are easy */
  tileAt(event, reach) {
    const box = this.grid.getBoundingClientRect()
    const gap = parseFloat(getComputedStyle(this.grid).columnGap)
    const pitch = (box.width + gap) / this.size
    const [x, y] = [(event.clientX - box.left + gap / 2) / pitch, (event.clientY - box.top + gap / 2) / pitch]
    const [column, row] = [Math.floor(x), Math.floor(y)]
    if (column < 0 || row < 0 || column >= this.size || row >= this.size) return -1
    return Math.hypot(x - column - 0.5, y - row - 0.5) <= reach ? row * this.size + column : -1
  }

  press(event) {
    if (!this.enabled || event.button) return
    const at = this.tileAt(event, 1)
    if (at < 0) return
    this.grid.setPointerCapture(event.pointerId)
    this.dragging = { moved: false, submit: at === this.path.at(-1) }
    if (!this.dragging.submit) this.tap(at)
  }

  drag(event) {
    // The path is empty if the turn ended or the word was cleared halfway through a drag
    if (!this.dragging || !this.enabled || !this.path.length) return
    const at = this.tileAt(event, 0.41)
    if (at < 0 || at === this.path.at(-1)) return
    if (at === this.path.at(-2)) this.setPath(this.path.slice(0, -1))
    else if (!this.path.includes(at) && this.near[this.path.at(-1)].includes(at)) this.setPath([...this.path, at])
    else return
    this.dragging.moved = true
  }

  release() {
    if (!this.dragging) return
    const { moved, submit } = this.dragging
    this.dragging = null
    if ((moved || submit) && this.path.length) this.onSubmit()
  }

  /** Adds a tile to the word, goes back to it, or starts a new word there */
  tap(at) {
    const used = this.path.indexOf(at)
    if (used >= 0) this.setPath(this.path.slice(0, used + 1))
    else if (this.path.length && this.near[this.path.at(-1)].includes(at)) this.setPath([...this.path, at])
    else this.setPath([at])
  }
}
