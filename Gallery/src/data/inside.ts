/**
 * Everything on the Inside The Mountain page: work that has no live page of its
 * own (coursework, papers, backends, experiments, apps you install). The words
 * live in Gallery/inside.json; the pictures are made by
 * tools/make-inside-pictures.py and named after each entry's slug.
 */
import rawLayers from "../../inside.json" with { type: "json" }
import { slugify } from "./projects.ts"
import { REPO_URL } from "./seo.ts"

export interface InsideItem {
  name: string
  slug: string
  description: string
  tags: string[]
  /** Repo-relative folder the card links to */
  folder: string
  /** Shown as a large card at the start of its layer */
  lead: boolean
}

/** A paper or slide deck that opens page by page in the reader */
export interface InsidePaper extends InsideItem {
  file: string
  pages: number
  /** Landscape pages, i.e. slides */
  wide: boolean
  /** Repo-relative recording that plays above the pages */
  audio?: string
}

export interface InsideLayer {
  id: string
  label: string
  tagline: string
  items: (InsideItem | InsidePaper)[]
}

interface RawItem {
  name: string
  description: string
  tags: string[]
  folder: string
  lead?: boolean
  file?: string
  pages?: number
  wide?: boolean
  audio?: string
}

export const isPaper = (item: InsideItem): item is InsidePaper => "pages" in item

const encodePath = (path: string) => path.split("/").map(encodeURIComponent).join("/")

export const folderUrl = (item: InsideItem) => `${REPO_URL}/tree/main/${encodePath(item.folder)}`
export const fileUrl = (paper: InsidePaper) => `${REPO_URL}/blob/main/${encodePath(paper.file)}`

export const pictureUrl = (item: InsideItem) => `/inside/${item.slug}.webp`
/** tools/make-inside-pictures.py copies the recording next to the page pictures */
export const audioUrl = (paper: InsidePaper) => `/inside/${paper.slug}/audio.mp3`
export { pageUrl } from "./insideUrls.ts"

/** Validates inside.json. Throws with a helpful message on bad data. */
export function parseLayers(raw: readonly { id: string; label: string; tagline: string; items: RawItem[] }[]): InsideLayer[] {
  const seen = new Set<string>()
  return raw.map((layer) => ({
    ...layer,
    items: layer.items.map((item) => {
      const where = `inside.json: ${layer.id} / ${item.name ?? "unnamed"}`
      if (!item.name || !item.description || !item.folder) throw new Error(`${where} needs name, description and folder`)
      if (!item.tags?.length) throw new Error(`${where} needs at least one tag`)
      if (Boolean(item.file) !== Boolean(item.pages)) throw new Error(`${where} needs both file and pages, or neither`)
      if (item.audio && !item.pages) throw new Error(`${where} can only have audio on a paper`)
      const slug = slugify(item.name)
      if (seen.has(slug)) throw new Error(`${where} duplicates the slug "${slug}"`)
      seen.add(slug)
      const base = { name: item.name, slug, description: item.description, tags: item.tags, folder: item.folder, lead: item.lead ?? false }
      return item.file && item.pages ? { ...base, file: item.file, pages: item.pages, wide: item.wide ?? false, audio: item.audio } : base
    }),
  }))
}

export const INSIDE: readonly InsideLayer[] = parseLayers(rawLayers)

export const INSIDE_COUNT = INSIDE.reduce((sum, layer) => sum + layer.items.length, 0)
