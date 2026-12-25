/**
 * In winter, snow really falls and piles up on the notice board's beam, and dragging across it rolls a snowball.
 * A snowman stands in it and throws a snowball when clicked, and a passing mouse pushes the snow aside.
 * The pile is the Snow Drift effect from the Effects Playground. Until it has loaded, or if it can't,
 * the drawn snow from valleyScene.ts is there on its own.
 */
import pileUrl from "../../../Effects/Snow Drift/snow-pile.js?url"

/** Remembers that this visitor has rolled a snowball on this visit, so the hint comes back on the next one */
const ROLLED_KEY = "snow-rolled"

interface SnowPile {
  roll(from: number, to: number): void
  pause(): void
  resume(): void
}

type CreateSnowPile = (options: Record<string, unknown>) => SnowPile

let script: Promise<CreateSnowPile> | undefined

/** A plain script that defines one global function */
function loadPile(): Promise<CreateSnowPile> {
  script ??= new Promise((resolve, reject) => {
    const tag = document.createElement("script")
    tag.src = pileUrl
    tag.onload = () => resolve((window as unknown as { createSnowPile: CreateSnowPile }).createSnowPile)
    tag.onerror = () => {
      script = undefined // try again the next time a board opens
      tag.remove()
      reject(new Error("The snow could not be loaded"))
    }
    document.head.append(tag)
  })
  return script
}

function hasRolled(): boolean {
  try {
    return sessionStorage.getItem(ROLLED_KEY) !== null
  } catch {
    return false // storage is blocked
  }
}

function rememberRolled() {
  try {
    sessionStorage.setItem(ROLLED_KEY, "1")
  } catch {
    // Storage is blocked: the hint comes back when the board opens again
  }
}

export class BoardSnow {
  private pile: SnowPile | undefined
  private isOpen = false
  private readonly host = document.createElement("div")
  private readonly ledge = document.createElement("div")
  private readonly grab = document.createElement("div")
  private readonly hint = document.createElement("p")

  constructor(
    private readonly panel: HTMLElement,
    scene: HTMLElement,
    trim: HTMLElement,
  ) {
    this.host.className = "panel__snow"
    this.ledge.className = "panel__ledge"
    this.grab.className = "panel__grab"
    this.hint.className = "panel__snow-hint"
    this.hint.textContent = "Drag Me"
    this.hint.hidden = hasRolled()
    // The pile only claims a press that picked up snow
    this.grab.addEventListener("pointermove", (e) => {
      if (!e.buttons || !this.grab.hasPointerCapture(e.pointerId)) return
      this.hint.hidden = true
      rememberRolled()
    })
    this.host.setAttribute("aria-hidden", "true")
    scene.after(this.host)
    trim.append(this.ledge, this.grab, this.hint)
    // The sky menu can change the season while a board is open
    new MutationObserver(() => void this.update()).observe(document.documentElement, { attributeFilter: ["data-season"] })
  }

  setOpen(isOpen: boolean) {
    this.isOpen = isOpen
    void this.update()
  }

  private get isWanted() {
    return this.isOpen && document.documentElement.dataset.season === "winter"
  }

  private async update() {
    if (!this.isWanted) return this.pile?.pause()
    if (!this.pile) {
      const create = await loadPile().catch(() => undefined)
      // The board may have closed, or another call may have finished, while the script loaded
      if (!create || this.pile || !this.isWanted) return
      this.pile = create({
        host: this.host,
        card: this.ledge,
        zone: this.grab,
        flakes: 70,
        fallRate: 2.5,
        maxDepth: 26,
        maxBall: 17,
        snow: "#f4faff",
        shade: "#f4faff",
        low: "#f4faff",
        ballLow: "#d5e6f4",
        ballEdge: "#b4cde2",
        shadow: "rgba(40, 70, 105, 0.22)",
        snowman: 0.86,
        snowmanScale: 0.85,
        push: true,
        stick: "#5b4636",
        coal: "#1b2a3a",
      })
      this.panel.classList.add("has-snow")
      // One snowball rolls in by itself and stops beside the hint, to show what the snow can do
      const rest = this.panel.offsetWidth > 560 ? 0.62 : 0.46
      this.hint.style.left = `${rest * 100}%`
      this.pile.roll(0.04, rest)
    }
    this.pile.resume()
  }
}
