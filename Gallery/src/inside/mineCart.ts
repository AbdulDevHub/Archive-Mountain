/** The mine cart along the bottom of the page: it rolls from the door to the lake as you scroll, and picks up a gem in every layer */
import { byId } from "../ui/dom.ts"

const HEIGHT = 76
const EDGE = 46
const WHEEL = 8

/** Height of the rail at a point along the track (0 to 1): a gentle ride that ends lower than it starts */
export const railAt = (t: number) => 44 + t * 12 + Math.sin(t * Math.PI * 5) * 5

/** Where on the track (0 to 1) each layer's gem lies: as far along as the page has scrolled when that layer reaches the middle of the window */
export function gemStops(tops: readonly number[], windowHeight: number, scrollable: number): number[] {
  return tops.map((top) => Math.min(0.97, Math.max(0.03, scrollable > 0 ? (top - windowHeight / 2) / scrollable : 0)))
}

export function startMineCart() {
  const root = byId("track")
  const svg = root.querySelector("svg")!
  const cart = byId<HTMLElement>("cart")
  const wheels = cart.querySelectorAll<SVGGElement>(".cart__wheel")
  const load = [...cart.querySelectorAll<SVGGElement>(".cart__gem")]
  const gems = [...root.querySelectorAll<SVGGElement>(".track__gem")]
  const layers = [...document.querySelectorAll<HTMLElement>(".layer")]
  let width = 0
  let scrollable = 0
  let stops: number[] = []
  let frame = 0

  const xAt = (t: number) => EDGE + t * (width - EDGE * 2)

  /** Draws the rail for this window, and puts the gems where their layers are */
  function lay() {
    width = document.documentElement.clientWidth
    scrollable = document.documentElement.scrollHeight - innerHeight
    root.hidden = scrollable < innerHeight / 2
    stops = gemStops(layers.map((layer) => layer.getBoundingClientRect().top + scrollY), innerHeight, scrollable)
    svg.setAttribute("viewBox", `0 0 ${width} ${HEIGHT}`)
    const tAt = (x: number) => (x - EDGE) / (width - EDGE * 2)
    let line = ""
    for (let x = 0; x <= width + 12; x += 12) line += `${x ? "L" : "M"}${x} ${railAt(tAt(x)).toFixed(1)}`
    let ties = ""
    for (let x = 14; x < width; x += 28) ties += `M${x} ${(railAt(tAt(x)) + 5).toFixed(1)}h13`
    root.querySelector(".track__bank")!.setAttribute("d", `${line}V${HEIGHT}H0z`)
    root.querySelector(".track__ties")!.setAttribute("d", ties)
    root.querySelector(".track__rail")!.setAttribute("d", line)
    gems.forEach((gem, i) => gem.setAttribute("transform", `translate(${xAt(stops[i]).toFixed(1)} ${(railAt(stops[i]) - 3).toFixed(1)})`))
    roll()
  }

  function roll() {
    const t = scrollable > 0 ? Math.min(1, Math.max(0, scrollY / scrollable)) : 0
    const x = xAt(t)
    root.classList.toggle("is-rolling", scrollY > 60)
    const slope = Math.atan2(railAt(t + 0.004) - railAt(t - 0.004), 0.008 * (width - EDGE * 2))
    cart.style.transform = `translate(${x.toFixed(1)}px, ${railAt(t).toFixed(1)}px) rotate(${slope.toFixed(4)}rad)`
    for (const wheel of wheels) wheel.style.transform = `rotate(${(x / WHEEL).toFixed(2)}rad)`
    stops.forEach((stop, i) => {
      const isTaken = t >= stop - 0.001
      gems[i].classList.toggle("is-taken", isTaken)
      load[i].classList.toggle("is-taken", isTaken)
    })
  }

  addEventListener("scroll", () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(roll)
  }, { passive: true })
  // The page's height changes with the window and as fonts arrive
  new ResizeObserver(lay).observe(document.body)
  addEventListener("resize", lay)

  // Pull the cart, or click further along the track, to move through the page
  let grab: number | null = null
  const pull = (e: PointerEvent) => scrollTo({ top: ((e.clientX - (grab ?? 0) - EDGE) / (width - EDGE * 2)) * scrollable, behavior: "instant" })
  root.addEventListener("pointerdown", (e) => {
    const onCart = (e.target as Element).closest("#cart")
    // A finger that lands on the rail may be starting a swipe, so only a tap (below) jumps
    if (e.button || (e.pointerType === "touch" && !onCart)) return
    e.preventDefault()
    grab = onCart ? e.clientX - xAt(scrollY / scrollable) : 0
    root.setPointerCapture(e.pointerId)
    root.classList.add("is-pulling")
    if (!onCart) pull(e)
  })
  root.addEventListener("click", (e) => (e as PointerEvent).pointerType === "touch" && !(e.target as Element).closest("#cart") && pull(e as PointerEvent))
  root.addEventListener("pointermove", (e) => grab !== null && pull(e))
  for (const end of ["pointerup", "pointercancel"] as const)
    root.addEventListener(end, () => {
      grab = null
      root.classList.remove("is-pulling")
    })
  lay()
}
