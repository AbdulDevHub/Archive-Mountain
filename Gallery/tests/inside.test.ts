import { existsSync, readdirSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"
import { audioUrl, folderUrl, INSIDE, INSIDE_COUNT, isPaper, pageUrl, parseLayers, pictureUrl } from "../src/data/inside.ts"
import { columnsFor, renderInsideHtml } from "../src/ui/insidePage.ts"

const repoRoot = resolve(import.meta.dirname, "../..")
const inPublic = (url: string) => resolve(repoRoot, "Gallery/public" + url)
const items = INSIDE.flatMap((layer) => layer.items)

describe("inside.json", () => {
  it("links to folders and files that exist in the repo", () => {
    const paths = items.flatMap((item) => (isPaper(item) ? [item.folder, item.file, ...(item.audio ? [item.audio] : [])] : [item.folder]))
    expect(paths.filter((path) => !existsSync(resolve(repoRoot, path)))).toEqual([])
  })

  it("has a picture for every entry and every page, and no leftovers", () => {
    const wanted = items.flatMap((item) => (isPaper(item) ? [...Array.from({ length: item.pages }, (_, i) => pageUrl(item.slug, i + 1)), ...(item.audio ? [audioUrl(item)] : [])] : [pictureUrl(item)]))
    expect(wanted.filter((url) => !existsSync(inPublic(url)))).toEqual([])
    const files = readdirSync(inPublic("/inside"), { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
    expect(files).toHaveLength(wanted.length)
  })

  it("fills every row of small cards (papers centre a short last row)", () => {
    for (const layer of INSIDE) {
      const small = layer.items.filter((item) => !item.lead && !isPaper(item)).length
      expect(small % columnsFor(small), layer.id).toBe(0)
    }
  })

  it("rejects bad entries with a helpful message", () => {
    const item = { name: "X", description: "A thing", tags: ["CSS"], folder: "x" }
    const layer = (...list: (typeof item & { pages?: number })[]) => [{ id: "a", label: "A", tagline: "t", items: list }]
    expect(() => parseLayers(layer({ ...item, folder: "" }))).toThrow(/needs name, description and folder/)
    expect(() => parseLayers(layer({ ...item, pages: 3 }))).toThrow(/both file and pages/)
    expect(() => parseLayers(layer(item, item))).toThrow(/duplicates the slug/)
  })
})

describe("inside page", () => {
  it("renders every entry with an encoded GitHub link", () => {
    const html = renderInsideHtml(INSIDE)
    expect(html.match(/class="(card|paper)[ "]/g)).toHaveLength(INSIDE_COUNT)
    for (const url of html.matchAll(/href="([^"]+)"/g)) expect(url[1]).not.toMatch(/\s/)
    expect(folderUrl(items[0])).toBe("https://github.com/AbdulDevHub/Archive-Mountain/tree/main/University/Inventory-Server")
  })
})
