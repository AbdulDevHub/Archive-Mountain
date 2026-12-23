/**
 * URL hash <-> view state. Deep links like `#apps` or `#tools/dupehunt`
 * open straight into a valley (and highlight a card), and the browser's
 * Back button flies you back out.
 */
import { isSectionId, type SectionId } from "./data/sections.ts"

export type Route =
  | { view: "overview" }
  | { view: "section"; id: SectionId; project?: string }

export function parseHash(hash: string): Route {
  let decoded: string
  try {
    decoded = decodeURIComponent(hash.replace(/^#\/?/, ""))
  } catch {
    return { view: "overview" } // malformed link, e.g. a stray "%"
  }
  const [first = "", project] = decoded.split("/")
  const slug = project || undefined
  if (isSectionId(first)) return { view: "section", id: first, project: slug }
  return { view: "overview" }
}

export function routeToHash(route: Route): string {
  if (route.view === "overview") return ""
  return "#" + (route.project ? `${route.id}/${route.project}` : route.id)
}

export function sameRoute(a: Route, b: Route): boolean {
  return routeToHash(a) === routeToHash(b)
}

export function createRouter(onChange: (route: Route) => void) {
  let current = parseHash(location.hash)

  window.addEventListener("popstate", () => {
    current = parseHash(location.hash)
    onChange(current)
  })

  return {
    get current() {
      return current
    },
    navigate(route: Route, options: { replace?: boolean } = {}) {
      if (sameRoute(route, current)) return
      const url = routeToHash(route) || location.pathname + location.search
      if (options.replace) history.replaceState(null, "", url)
      else history.pushState(null, "", url)
      current = route
      onChange(route)
    },
  }
}
