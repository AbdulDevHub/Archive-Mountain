/**
 * The row of valley buttons at the bottom of the screen. It mirrors what the
 * 3D labels do, so the island is fully usable with a keyboard or screen reader.
 */
import type { Route } from "../router.ts"
import { SECTIONS, type SectionId } from "../data/sections.ts"
import { escapeHtml } from "./directory.ts"
import { byId } from "./dom.ts"

export interface DockHandlers {
  navigate(route: Route): void
  preview(id: SectionId | null): void
}

export function createDock(counts: Map<SectionId, number>, total: number, handlers: DockHandlers) {
  const dock = byId("dock")
  // Each label comes in two lengths, and the stylesheet shows the one that fits
  const label = (full: string, short: string) =>
    `<span class="dot" aria-hidden="true"></span><span class="dock__full" aria-hidden="true">${escapeHtml(full)}</span><span class="dock__short" aria-hidden="true">${escapeHtml(short)}</span>`
  const button = (key: string, full: string, short: string, accent: string, count: number) =>
    `<button type="button" class="dock__item" data-key="${key}" aria-label="${escapeHtml(full)}, ${count} projects" style="--accent:${accent}">
      ${label(full, short)}<span class="dock__count" aria-hidden="true">${count}</span>
    </button>`

  dock.innerHTML =
    button("all", "All", "All", "#38bdf8", total) + SECTIONS.map((s) => button(s.id, s.label, s.short, s.accent, counts.get(s.id) ?? 0)).join("") +
    `<a class="dock__item" href="/inside/" aria-label="Inside The Mountain" style="--accent:#c8553d">${label("Inside The Mountain", "Inside")}</a>`

  dock.addEventListener("click", (e) => {
    const key = (e.target as HTMLElement).closest<HTMLElement>(".dock__item")?.dataset.key
    if (!key) return
    handlers.navigate(key === "all" ? { view: "all" } : { view: "section", id: key as SectionId })
  })
  dock.addEventListener("pointerover", (e) => {
    const key = (e.target as HTMLElement).closest<HTMLElement>(".dock__item")?.dataset.key
    handlers.preview(key && key !== "all" ? (key as SectionId) : null)
  })
  dock.addEventListener("pointerleave", () => handlers.preview(null))

  return {
    setActive(route: Route) {
      const active = route.view === "all" ? "all" : route.view === "section" ? route.id : null
      for (const item of dock.querySelectorAll<HTMLElement>("[data-key]")) {
        const on = item.dataset.key === active
        item.classList.toggle("is-active", on)
        if (on) item.setAttribute("aria-current", "true")
        else item.removeAttribute("aria-current")
      }
    },
  }
}
