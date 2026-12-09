// Small DOM helpers shared by the views.

export const $ = (id) => document.getElementById(id)

export const icon = (name, cls = "icon") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`

/** Parses one HTML string into an element. */
export function h(html) {
  const t = document.createElement("template")
  t.innerHTML = html.trim()
  return t.content.firstElementChild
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
