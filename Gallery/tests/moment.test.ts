import { describe, expect, it } from "vitest"
import { parseMoment, resolveMoment } from "../src/ui/skyMenu.ts"
import { daylightAt } from "../src/world/lighting.ts"
import { LOOKS, SEASONS, seasonOf, sunHour } from "../src/world/seasons.ts"

describe("daylight", () => {
  it("is dark at night and light by day", () => {
    expect(daylightAt(2).night).toBe(1)
    expect(daylightAt(23).night).toBe(1)
    expect(daylightAt(12).night).toBe(0)
  })

  it("is highest around midday and low at sunset", () => {
    expect(daylightAt(12.5).elevation).toBeGreaterThan(daylightAt(18).elevation)
    expect(daylightAt(18.3).elevation).toBeLessThan(20)
  })

  it("changes gently, with no jump at midnight", () => {
    for (let h = 0; h < 24; h += 0.1) {
      const [a, b] = [daylightAt(h), daylightAt(h + 0.1)]
      expect(Math.abs(a.night - b.night), `at ${h}`).toBeLessThan(0.1)
      expect(Math.abs(a.sunIntensity - b.sunIntensity), `at ${h}`).toBeLessThan(0.25)
    }
  })
})

describe("seasons", () => {
  it("follows the calendar", () => {
    const month = (m: number) => seasonOf(new Date(2026, m, 15))
    expect([0, 3, 6, 9, 11].map(month)).toEqual(["winter", "spring", "summer", "autumn", "winter"])
  })

  it("maps the real sunrise and sunset onto the sun's own clock, always moving forward", () => {
    for (const season of SEASONS) {
      const { sunrise, sunset } = LOOKS[season]
      expect(sunHour(sunrise, season)).toBeCloseTo(6.5)
      expect(sunHour(sunset, season)).toBeCloseTo(18.5)
      for (let h = 0; h < 24; h += 0.25) expect(sunHour(h + 0.25, season)).toBeGreaterThan(sunHour(h, season))
    }
    // Six in the evening: dark in winter, bright in summer
    expect(daylightAt(sunHour(18.5, "winter")).night).toBeGreaterThan(0.6)
    expect(daylightAt(sunHour(18.5, "summer")).night).toBeLessThan(0.1)
  })
})

describe("time and season choice", () => {
  it("falls back to the real clock for anything unknown", () => {
    expect(parseMoment({})).toEqual({ time: "live", season: "live" })
    expect(parseMoment({ time: "teatime", season: 7 })).toEqual({ time: "live", season: "live" })
    expect(parseMoment({ time: "night", season: "winter" })).toEqual({ time: "night", season: "winter" })
  })

  it("resolves live to now, and names to an hour that looks the part", () => {
    const now = new Date(2026, 6, 1, 9, 30)
    expect(resolveMoment({ time: "live", season: "live" }, now)).toEqual({ hour: 9.5, season: "summer" })
    for (const season of SEASONS) {
      const night = resolveMoment({ time: "night", season }, now)
      const day = resolveMoment({ time: "day", season }, now)
      expect(daylightAt(sunHour(night.hour, season)).night).toBe(1)
      expect(daylightAt(sunHour(day.hour, season)).night).toBe(0)
    }
  })
})
