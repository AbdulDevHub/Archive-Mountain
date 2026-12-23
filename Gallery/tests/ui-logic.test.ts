import { describe, expect, it } from "vitest"
import { PROJECTS } from "../src/data/projects.ts"
import { parseHash, routeToHash } from "../src/router.ts"
import { searchProjects } from "../src/ui/searchIndex.ts"

describe("router", () => {
  it("parses valleys and deep links to a card", () => {
    expect(parseHash("")).toEqual({ view: "overview" })
    expect(parseHash("#apps")).toEqual({ view: "section", id: "apps", project: undefined })
    expect(parseHash("#tools/dupehunt")).toEqual({ view: "section", id: "tools", project: "dupehunt" })
    expect(parseHash("#all")).toEqual({ view: "overview" }) // old links to the retired list of everything
    expect(parseHash("#not-a-valley")).toEqual({ view: "overview" })
    expect(parseHash("#apps/%")).toEqual({ view: "overview" }) // malformed links must not crash
  })

  it("round-trips routes through the hash", () => {
    for (const hash of ["#apps", "#games/uno"]) expect(routeToHash(parseHash(hash))).toBe(hash)
    expect(routeToHash({ view: "overview" })).toBe("")
  })
})

describe("search", () => {
  it("ranks name matches above tag and description matches", () => {
    const names = searchProjects("uno", PROJECTS).map((p) => p.name)
    expect(names[0]).toBe("UNO")
  })

  it("requires every word to match", () => {
    const results = searchProjects("webgl fluid", PROJECTS)
    expect(results.length).toBeGreaterThan(0)
    for (const p of results) expect(p.tags.join(" ") + p.name + p.description).toMatch(/fluid/i)
  })

  it("finds projects by tech tag and returns nothing for nonsense", () => {
    expect(searchProjects("react", PROJECTS).some((p) => p.name === "Bulk File Renamer")).toBe(true)
    expect(searchProjects("zzzqqq", PROJECTS)).toEqual([])
    expect(searchProjects("   ", PROJECTS)).toEqual([])
  })
})
