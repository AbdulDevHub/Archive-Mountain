/**
 * The four seasons as plain data. No three.js here, so the calendar rules can
 * be unit-tested. The world reads a season's look and eases towards it.
 */
export type Season = "spring" | "summer" | "autumn" | "winter"

export const SEASONS: readonly Season[] = ["spring", "summer", "autumn", "winter"]

export type WeatherKind = "petals" | "fireflies" | "leaves" | "snow"

export interface SeasonLook {
  /** Colour the meadows lean towards, and how far (0 keeps each valley's own green) */
  grass: string
  grassMix: number
  /** Height the summit's snow reaches down to */
  snowLine: number
  /** How much of the low ground is under snow, 0-1 */
  groundSnow: number
  /** Snow lying on roofs, trees and rocks, 0-1 */
  roofSnow: number
  leafy: readonly string[]
  pines: readonly string[]
  weather: WeatherKind
  /** Clock hours of sunrise and sunset */
  sunrise: number
  sunset: number
}

const PINES = ["#3f7d4e", "#4a8a55", "#356e45"]

export const LOOKS: Record<Season, SeasonLook> = {
  spring: {
    grass: "#a5da6c",
    grassMix: 0.35,
    snowLine: 25,
    groundSnow: 0,
    roofSnow: 0,
    leafy: ["#f7b7d0", "#fbd3e1", "#a9d872", "#8fcb63"],
    pines: PINES,
    weather: "petals",
    sunrise: 6.6,
    sunset: 19.6,
  },
  summer: {
    grass: "#96c96b",
    grassMix: 0,
    snowLine: 27,
    groundSnow: 0,
    roofSnow: 0,
    leafy: ["#6fb35a", "#86c25e", "#9bcf62", "#5fa552"],
    pines: PINES,
    weather: "fireflies",
    sunrise: 5.9,
    sunset: 20.8,
  },
  autumn: {
    grass: "#c9b45c",
    grassMix: 0.6,
    snowLine: 25,
    groundSnow: 0,
    roofSnow: 0,
    leafy: ["#e8862e", "#d9542b", "#f2b53a", "#c23b2e"],
    pines: ["#4d7a48", "#5a8450", "#456b41"],
    weather: "leaves",
    sunrise: 7.1,
    sunset: 18.4,
  },
  winter: {
    grass: "#a9b58c",
    grassMix: 0.6,
    snowLine: 17,
    groundSnow: 0.72,
    roofSnow: 1,
    leafy: ["#8f9a78", "#a08a6c", "#97a184", "#85795f"],
    pines: ["#33684a", "#3d7455", "#2c5c42"],
    weather: "snow",
    sunrise: 7.7,
    sunset: 16.8,
  },
}

/** Season for a date, by calendar month (March starts spring, and so on) */
export function seasonOf(date: Date): Season {
  return SEASONS[Math.floor(((date.getMonth() + 10) % 12) / 3)]
}

/**
 * Turns a clock hour into a "sun hour", where the sun always rises at 6.5 and
 * sets at 18.5, so winter evenings get dark early and summer ones stay light.
 */
export function sunHour(hour: number, season: Season): number {
  const { sunrise, sunset } = LOOKS[season]
  const stops = [
    [0, 0],
    [sunrise, 6.5],
    [12.5, 12.5],
    [sunset, 18.5],
    [24, 24],
  ]
  const i = Math.max(1, stops.findIndex(([clock]) => hour <= clock))
  const [a, b] = [stops[i - 1], stops[i]]
  return a[1] + ((hour - a[0]) / (b[0] - a[0])) * (b[1] - a[1])
}
