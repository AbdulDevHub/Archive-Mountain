/** Shows the source code, lights up the lines that ran, and replays a move slowly. */
import { TEXT_BASE, REGISTER_NAMES } from "./assembler.js"
import { functionAt } from "./game.js"

const SHOWN_REGISTERS = ["pc", "ra", "sp", "a0", "a7", "t0", "t1", "t2", "t3", "t4", "s0", "s1", "s2", "s3", "s4"]
const PRINTING = new Set(["print_board", "get_cell_char"])
const STEPS_PER_SECOND = 24

const escape = (text) => text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])
const span = (kind, text) => `<span class="${kind}">${escape(text)}</span>`

function colour(line) {
  const [, code, comment] = /^((?:[^"#]|"(?:[^"\\]|\\.)*")*)(#.*)?$/s.exec(line) ?? [, line, ""]
  const [, label, rest] = /^([\w.$]+:)?(.*)$/s.exec(code)
  const coloured = rest.replace(/("(?:[^"\\]|\\.)*")|(^\s*)([.\w]+)|\b(zero|ra|sp|[ats]\d{1,2})\b|(-?\b(?:0x[\da-f]+|\d+)\b)|([<>&])/gi, (all, string, indent, op, register, number) => {
    if (string) return span("s", string)
    if (op) return indent + span("o", op)
    if (register) return span("r", register)
    if (number) return span("n", number)
    return escape(all)
  })
  return (label ? span("l", label) : "") + coloured + (comment ? span("c", comment) : "")
}

export class CodeView {
  constructor({ lines, map, path, caption, count, registers, replay }, source, program) {
    Object.assign(this, { lines, map, path, caption, count, registers, replayButton: replay, program })
    this.source = source.split(/\r?\n/)
    this.reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
    this.hits = new Map()
    this.notes = this.readNotes()

    lines.innerHTML = this.source.map((line) => `<div>${colour(line) || " "}</div>`).join("")
    registers.innerHTML = SHOWN_REGISTERS.map((name) => `<div><dt>${name}</dt><dd></dd></div>`).join("")
    this.cells = [...registers.querySelectorAll("dd")]

    lines.addEventListener("scroll", () => this.drawMap(), { passive: true })
    new ResizeObserver(() => this.drawMap()).observe(lines)
    map.addEventListener("pointerdown", (event) => {
      const jump = (e) => (lines.scrollTop = ((e.clientY - map.getBoundingClientRect().top) / map.clientHeight) * lines.scrollHeight - lines.clientHeight / 2)
      jump(event)
      map.setPointerCapture(event.pointerId)
      map.onpointermove = jump
      map.onpointerup = () => (map.onpointermove = null)
    })
    path.addEventListener("click", (event) => {
      const name = event.target.closest("button")?.dataset.name
      if (name) this.showFunction(name)
    })
    // An ordinary mouse wheel scrolls this row sideways
    path.addEventListener("wheel", (event) => {
      if (event.deltaX || path.scrollWidth <= path.clientWidth) return
      event.preventDefault()
      path.scrollLeft += event.deltaY
    })
  }

  /** The "NAME: what it does" headings the author wrote above each function */
  readNotes() {
    const notes = new Map()
    for (const line of this.source) {
      const match = /^# ([A-Z_]+): (.+)$/.exec(line)
      if (match) notes.set(match[1].toLowerCase(), match[2])
    }
    return notes
  }

  /** Lights the lines that ran during a turn and moves to the part that mattered */
  show(turn, focus) {
    this.stop()
    this.light(turn.lineHits)
    this.count.textContent = `${turn.steps.toLocaleString("en")} instructions just ran`
    this.path.innerHTML = turn.calls.map(([name, steps]) => `<button type="button" data-name="${name}" title="${this.notes.get(name) ?? ""}">${name} <span>${steps.toLocaleString("en")}</span></button>`).join("")
    this.showFunction(turn.calls.some(([name]) => name === focus) ? focus : turn.calls[0][0])
  }

  light(hits) {
    for (const line of this.hits.keys()) if (!hits.has(line)) this.lines.children[line - 1].removeAttribute("class")
    for (const line of hits.keys()) this.lines.children[line - 1].className = "lit"
    this.hits = hits
    this.drawMap()
  }

  showFunction(name) {
    const { line } = this.program.symbols.get(name)
    this.markFunction(name)
    this.caption.innerHTML = `${span("name", name)} ${escape(this.notes.get(name) ?? "")}`
    this.scrollTo(line, 0.12)
  }

  markFunction(name) {
    const { path } = this
    if (path.querySelector("[data-current]")?.dataset.name === name) return
    for (const button of path.children) {
      const current = button.dataset.name === name
      button.toggleAttribute("data-current", current)
      if (current) path.scrollLeft = button.offsetLeft - path.clientWidth / 2 + button.offsetWidth / 2
    }
  }

  scrollTo(line, share) {
    const top = this.lines.children[line - 1].offsetTop - this.lines.clientHeight * share
    this.lines.scrollTo({ top, behavior: this.reducedMotion.matches ? "auto" : "smooth" })
  }

  /** The whole file at a glance: every line as a sliver, the lit ones glowing */
  drawMap() {
    const { map, lines, source, hits } = this
    const ratio = devicePixelRatio || 1
    const [w, h] = [map.clientWidth, map.clientHeight]
    if (!w || !h) return
    if (map.width !== Math.round(w * ratio) || map.height !== Math.round(h * ratio)) [map.width, map.height] = [Math.round(w * ratio), Math.round(h * ratio)]
    const context = map.getContext("2d")
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.clearRect(0, 0, w, h)
    const row = h / source.length
    context.fillStyle = "#4a4458"
    source.forEach((line, i) => {
      const text = line.trimStart()
      if (text) context.fillRect(4 + (line.length - text.length) * 0.4, i * row, Math.min(text.length * 0.5, w - 10), row * 0.7)
    })
    context.fillStyle = "#ffb454"
    for (const line of hits.keys()) context.fillRect(3, (line - 1) * row, w - 6, Math.max(row, 1.2))
    context.strokeStyle = "#b9b2c9"
    context.strokeRect(0.5, (lines.scrollTop / lines.scrollHeight) * h + 0.5, w - 1, Math.max((lines.clientHeight / lines.scrollHeight) * h - 1, 4))
  }

  showRegisters(machine) {
    SHOWN_REGISTERS.forEach((name, i) => {
      const value = name === "pc" ? machine.pc : machine.registers[REGISTER_NAMES.indexOf(name)]
      const text = Math.abs(value) < 10000 && !["pc", "ra", "sp"].includes(name) ? String(value) : `0x${(value >>> 0).toString(16)}`
      const cell = this.cells[i]
      cell.toggleAttribute("data-changed", Boolean(this.replaying) && cell.textContent !== text)
      cell.textContent = text
    })
  }

  /** Runs the last move again on a copy of the machine, slowly enough to follow */
  replay(machine) {
    const before = { hits: this.hits, caption: this.caption.innerHTML }
    const { program } = this
    const visits = new Map()
    const lit = new Map()
    let credit = 0
    let last = performance.now()
    let current = null
    this.stop()
    this.light(lit)
    this.replaying = true
    this.replayButton.textContent = "Stop"
    this.replayButton.setAttribute("aria-pressed", "true")

    const step = () => {
      const index = (machine.pc - TEXT_BASE) >> 2
      const line = program.lines[index]
      visits.set(line, (visits.get(line) ?? 0) + 1)
      machine.step()
      if (!lit.has(line)) {
        lit.set(line, 1)
        this.lines.children[line - 1].className = "lit"
      }
      return line
    }
    const frame = (now) => {
      credit += Math.min(now - last, 100) / 1000
      last = now
      let line = null
      while (credit > 0 && machine.status === "ready") {
        line = step()
        // Drawing the board takes thousands of instructions, so hurry through it, and speed up inside loops
        const name = functionAt(program, machine.pc)
        credit -= PRINTING.has(name) ? 1 / 40_000 : 1 / (STEPS_PER_SECOND * Math.max(1, visits.get(line) - 1) ** 1.6)
      }
      if (line) {
        current?.removeAttribute("data-now")
        current = this.lines.children[line - 1]
        current.setAttribute("data-now", "")
        const top = current.offsetTop - this.lines.scrollTop
        if (top < 40 || top > this.lines.clientHeight - 60) this.lines.scrollTop = current.offsetTop - this.lines.clientHeight * 0.35
        const name = functionAt(program, machine.pc)
        const caption = `${span("name", name)} ${escape(this.notes.get(name) ?? "")}`
        if (this.caption.innerHTML !== caption) this.caption.innerHTML = caption
        this.markFunction(name)
        this.showRegisters(machine)
        this.drawMap()
      }
      if (machine.status !== "ready") return this.stop()
      this.timer = requestAnimationFrame(frame)
    }
    this.finish = () => {
      current?.removeAttribute("data-now")
      this.light(before.hits)
      this.caption.innerHTML = before.caption
    }
    this.timer = requestAnimationFrame(frame)
  }

  stop() {
    if (!this.replaying) return
    cancelAnimationFrame(this.timer)
    this.replaying = false
    this.finish()
    this.replayButton.textContent = "Watch The Last Move"
    this.replayButton.removeAttribute("aria-pressed")
  }
}
