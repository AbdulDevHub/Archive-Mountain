// Small DOM helpers shared by the views.

export const $ = (id) => document.getElementById(id)

export const icon = (name, cls = "icon") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`

/** Parses one HTML string into an element. */
export function h(html) {
  const t = document.createElement("template")
  t.innerHTML = html.trim()
  return t.content.firstElementChild
}

/** Shuts the voice settings, wherever that is asked for. */
export function closeVoicePanel() {
  $("voicePanel").hidden = true
  $("lVoice").setAttribute("aria-expanded", "false")
}

let toastTimer = 0
export function toast(message, { timeout = 3200 } = {}) {
  const el = $("toast")
  el.textContent = message
  el.hidden = false
  el.classList.remove("show")
  void el.offsetWidth
  el.classList.add("show")
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    el.classList.remove("show")
    setTimeout(() => (el.hidden = true), 300)
  }, timeout)
}

export function timeAgo(ms) {
  const s = Math.max(0, (Date.now() - ms) / 1000)
  if (s < 60) return "just now"
  const units = [
    ["minute", 60],
    ["hour", 3600],
    ["day", 86400],
    ["week", 604800],
    ["month", 2592000],
    ["year", 31536000],
  ]
  let unit = units[0]
  for (const u of units) if (s >= u[1]) unit = u
  const n = Math.floor(s / unit[1])
  return `${n} ${unit[0]}${n === 1 ? "" : "s"} ago`
}

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches

export const naturalCompare = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }).compare

/** Runs `fn` over `items` with at most `limit` in flight. */
export async function pool(items, limit, fn) {
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++
      await fn(items[i], i)
    }
  })
  await Promise.all(workers)
}

// Ripple: a soft circle of light spreads from where a button is pressed. One listener covers
// every button, present and future. The ripple sits in a clipping layer with the button's own
// rounding, so buttons keep their overflow and layout.
const RIPPLE = "button.btn, button.ibtn, button.pill, button.home-browse, .toc button, .popover button"

export function initRipple() {
  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || prefersReducedMotion()) return
    const btn = e.target.closest?.(RIPPLE)
    if (!btn || btn.disabled) return
    if (getComputedStyle(btn).position === "static") btn.style.position = "relative"
    const box = btn.getBoundingClientRect()
    const size = Math.hypot(Math.max(e.clientX - box.left, box.right - e.clientX), Math.max(e.clientY - box.top, box.bottom - e.clientY)) * 2
    const layer = document.createElement("span")
    layer.className = "ripple-layer"
    const dot = document.createElement("span")
    dot.className = "ripple"
    dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - box.left - size / 2}px;top:${e.clientY - box.top - size / 2}px`
    layer.append(dot)
    btn.append(layer)
    const grow = dot.animate([{ transform: "scale(0)", opacity: 0.38 }, { transform: "scale(1)", opacity: 0.24 }], {
      duration: 420,
      easing: "cubic-bezier(.2,.8,.2,1)",
      fill: "forwards",
    })
    const release = () => {
      removeEventListener("pointerup", release)
      removeEventListener("pointercancel", release)
      grow.finished
        .catch(() => {})
        .then(() => dot.animate([{ opacity: 0.24 }, { opacity: 0 }], { duration: 380, easing: "ease-out", fill: "forwards" }).finished)
        .then(() => layer.remove(), () => layer.remove())
    }
    addEventListener("pointerup", release)
    addEventListener("pointercancel", release)
  })
}
