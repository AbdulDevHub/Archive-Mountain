/**
 * The time and season menu. Both follow the visitor's clock and calendar
 * until they pick something else; the choice is remembered per browser.
 * `?time=night&season=winter` in the address overrides it for one visit.
 */
import { SEASONS, seasonOf, LOOKS, type Season } from "../world/seasons.ts"
import { byId } from "./dom.ts"

const STORAGE_KEY = "archive-mountain:sky"

const TIMES = ["dawn", "day", "sunset", "night"] as const
type Time = (typeof TIMES)[number]

export interface Moment {
  time: Time | "live"
  season: Season | "live"
}

/** Anything unknown falls back to following the real clock or calendar */
export function parseMoment(raw: { time?: unknown; season?: unknown }): Moment {
  return {
    time: TIMES.find((t) => t === raw.time) ?? "live",
    season: SEASONS.find((s) => s === raw.season) ?? "live",
  }
}

/** The clock hour and season to show for a choice */
export function resolveMoment({ time, season }: Moment, now: Date): { hour: number; season: Season } {
  const shown = season === "live" ? seasonOf(now) : season
  const { sunrise, sunset } = LOOKS[shown]
  const hours: Record<Moment["time"], number> = { live: now.getHours() + now.getMinutes() / 60, dawn: sunrise + 0.1, day: 11.2, sunset: sunset - 0.2, night: 23 }
  return { hour: hours[time], season: shown }
}

/** Which of the four looks a clock hour belongs to, for the parts of the page that are drawn flat */
export function timeOf(hour: number, season: Season): Time {
  const { sunrise, sunset } = LOOKS[season]
  if (hour < sunrise - 0.6 || hour > sunset + 0.4) return "night"
  if (hour < sunrise + 1.2) return "dawn"
  return hour > sunset - 1.3 ? "sunset" : "day"
}

function loadSaved(): Moment {
  try {
    return parseMoment(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") ?? {})
  } catch {
    // Storage blocked or damaged: follow the clock
    return parseMoment({})
  }
}

const title = (word: string) => word[0].toUpperCase() + word.slice(1)

export function createSkyMenu(onChange: (hour: number, season: Season) => void) {
  const root = byId("sky-menu")
  const toggle = byId("sky-toggle")
  const popover = byId("sky-popover")
  // The address can override what is shown, but only real choices in the menu are saved
  const saved = loadSaved()
  const moment = parseMoment({ ...saved, ...Object.fromEntries(new URLSearchParams(location.search)) })

  const group = (name: keyof Moment, legend: string, live: string, options: readonly string[]) =>
    `<fieldset class="sky-menu__group"><legend>${legend}</legend><div class="sky-menu__choices">${["live", ...options]
      .map((o) => `<label><input type="radio" name="sky-${name}" value="${o}" ${moment[name] === o ? "checked" : ""} /><span>${o === "live" ? live : title(o)}</span></label>`)
      .join("")}</div></fieldset>`
  popover.innerHTML =
    group("time", "Time Of Day", "Right Now", TIMES) +
    group("season", "Season", "This Season", SEASONS)

  const apply = () => {
    const { hour, season } = resolveMoment(moment, new Date())
    const page = document.documentElement
    page.dataset.time = timeOf(hour, season)
    page.dataset.season = season
    page.classList.toggle("is-night", page.dataset.time === "night")
    onChange(hour, season)
  }
  const setOpen = (open: boolean) => {
    popover.hidden = !open
    toggle.setAttribute("aria-expanded", String(open))
  }

  popover.addEventListener("change", (e) => {
    const input = e.target as HTMLInputElement
    const choice = { [input.name.slice(4)]: input.value }
    Object.assign(moment, parseMoment({ ...moment, ...choice }))
    Object.assign(saved, parseMoment({ ...saved, ...choice }))
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
    } catch {
      // Not remembered, but it still works for this visit
    }
    apply()
  })
  toggle.addEventListener("click", () => setOpen(!!popover.hidden))
  root.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || popover.hidden) return
    e.preventDefault() // so Escape doesn't also leave the open valley
    setOpen(false)
    toggle.focus()
  })
  document.addEventListener("pointerdown", (e) => !root.contains(e.target as Node) && setOpen(false))

  apply()
  // Keep up with the real clock while the page stays open
  setInterval(apply, 60_000)
}
