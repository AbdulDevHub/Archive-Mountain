/**
 * In winter, a bank of snow lies along the bottom of the island with a snowman standing in it.
 * Moving the pointer through the snow pushes it aside, and clicking the snowman makes him throw a snowball.
 * It is the Snow Bank effect from the Effects Playground. The close button clears it away for the rest of
 * that winter. It stays off on narrow screens, where the valley buttons fill the bottom edge, and while a
 * board is open, since the board covers the snowman.
 */
import bankUrl from "../../../Effects/Snow Bank/snow-bank.js?url"

/** Remembers which winter the visitor cleared the snow in, so it comes back the next one */
const CLOSED_KEY = "snow-bank-closed"

interface SnowBank {
  pause(): void
  resume(): void
  destroy(): void
}

type CreateSnowBank = (options: Record<string, unknown>) => SnowBank

/** December belongs to the winter that runs into the next year */
function winterId(now = new Date()): string {
  return String(now.getMonth() === 11 ? now.getFullYear() : now.getFullYear() - 1)
}

function wasClosed(): boolean {
  try {
    return localStorage.getItem(CLOSED_KEY) === winterId()
  } catch {
    return false // storage is blocked
  }
}

function rememberClosed() {
  try {
    localStorage.setItem(CLOSED_KEY, winterId())
  } catch {
    // Storage is blocked: the snow comes back on the next visit
  }
}

let script: Promise<CreateSnowBank> | undefined

/** A plain script that defines one global function */
function loadBank(): Promise<CreateSnowBank> {
  script ??= new Promise((resolve, reject) => {
    const tag = document.createElement("script")
    tag.src = bankUrl
    tag.onload = () => resolve((window as unknown as { createSnowBank: CreateSnowBank }).createSnowBank)
    tag.onerror = () => {
      script = undefined
      tag.remove()
      reject(new Error("The snow bank could not be loaded"))
    }
    document.head.append(tag)
  })
  return script
}

export function createSnowBank(after: HTMLElement) {
  const host = document.createElement("div")
  host.className = "snow-bank"
  host.hidden = true
  const close = document.createElement("button")
  close.type = "button"
  close.className = "icon-btn snow-bank__close"
  close.setAttribute("aria-label", "Clear the snow away")
  close.title = "Clear the snow away"
  close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>'
  host.append(close)
  after.after(host)

  const wide = matchMedia("(min-width: 700px)")
  let bank: SnowBank | undefined
  let closed = wasClosed()

  const isWanted = () =>
    !closed && wide.matches && document.documentElement.dataset.season === "winter" && !document.body.classList.contains("has-panel")

  async function update() {
    if (!isWanted()) {
      host.hidden = true
      return bank?.pause()
    }
    host.hidden = false
    if (!bank) {
      const create = await loadBank().catch(() => undefined)
      // Things may have changed while the script loaded
      if (!create || bank || !isWanted()) return void (host.hidden = !bank || !isWanted())
      bank = create({
        host,
        flakes: 40,
        depth: 26,
        maxDepth: 56,
        snowmanAt: 0.9,
        snow: "#f4faff",
        shade: "#d5e6f4",
        low: "#e3eef8",
        speck: "rgba(70, 110, 150, 0.16)",
        shadow: "rgba(30, 60, 95, 0.28)",
      })
    }
    bank.resume()
  }

  close.addEventListener("click", () => {
    closed = true
    rememberClosed()
    bank?.destroy()
    bank = undefined
    void update()
  })
  // The sky menu can change the season, and boards open and close
  new MutationObserver(() => void update()).observe(document.documentElement, { attributeFilter: ["data-season"] })
  new MutationObserver(() => void update()).observe(document.body, { attributeFilter: ["class"] })
  wide.addEventListener("change", () => void update())
  void update()
}
