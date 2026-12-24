/**
 * Pure HTML-string renderers for the Inside The Mountain page. They run at build
 * time (see vite.config.ts), so the page works without JavaScript; inside/main.ts
 * only adds the paper reader and the highlighted layer in the menu.
 */
import { audioUrl, fileUrl, folderUrl, isPaper, pageUrl, pictureUrl, type InsideItem, type InsideLayer, type InsidePaper } from "../data/inside.ts"
import { ledgeHtml, renderEntrance, renderTrack } from "./cavern.ts"
import { escapeHtml } from "./directory.ts"
import { facetsSvg } from "./strata.ts"

/** The rock each layer is cut through: lantern-lit brown at the door, then slate, then the cold blue around the lake */
const ROCK: Record<string, { base: string; light: string; dark: string; accent: string }> = {
  "course-projects": { base: "#5f4838", light: "#7d614c", dark: "#48352a", accent: "#2f6fe0" },
  papers: { base: "#54413a", light: "#6f584e", dark: "#3f302b", accent: "#8a5f3c" },
  essays: { base: "#4d3f47", light: "#67565f", dark: "#392e35", accent: "#7a5233" },
  labs: { base: "#433f58", light: "#5d5876", dark: "#312e43", accent: "#5b4bb5" },
  ai: { base: "#2f4a51", light: "#44666e", dark: "#22383e", accent: "#23724a" },
  backend: { base: "#28465a", light: "#3b6078", dark: "#1d3545", accent: "#1f6f8b" },
  installable: { base: "#223b56", light: "#345475", dark: "#192c42", accent: "#b1482f" },
}
/** The gem the mine cart picks up in each layer */
const GEMS: Record<string, [light: string, dark: string]> = {
  "course-projects": ["#8fb9ff", "#3f7ff0"],
  papers: ["#ffd76b", "#f0a92e"],
  essays: ["#ffb08a", "#e8693a"],
  labs: ["#c9a7ff", "#8a5be0"],
  ai: ["#9df0b4", "#36b06a"],
  backend: ["#9be8ff", "#45b5dd"],
  installable: ["#ff9fb4", "#e0567a"],
}
const ROOF = { base: "#3b2a21", light: "#5b4434", dark: "#2b1e18" }
const LAKE = { base: "#176478", light: "#48b6c4", dark: "#1b7488" }

const tagList = (item: InsideItem) => `<ul class="card__tags" aria-label="Built with">${item.tags.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>`

function renderCard(item: InsideItem): string {
  return `
      <a class="card${item.lead ? " card--lead" : ""}" id="${item.slug}" href="${folderUrl(item)}" target="_blank" rel="noopener">
        <img class="card__image" src="${pictureUrl(item)}" alt="" loading="lazy" decoding="async" width="800" height="500" />
        <span class="card__body">
          <span class="card__name">${escapeHtml(item.name)}</span>
          <span class="card__description">${escapeHtml(item.description)}</span>
          ${tagList(item)}
        </span>
      </a>`
}

/** A small pile of the paper's real first pages */
function renderPaper(paper: InsidePaper): string {
  const sheets = [3, 2, 1]
    .filter((page) => page <= paper.pages)
    .map((page) => `<img src="${pageUrl(paper.slug, page)}" alt="" loading="lazy" decoding="async" />`)
    .join("")
  return `
      <a class="paper${paper.wide ? " paper--wide" : ""}" id="${paper.slug}" href="${fileUrl(paper)}" target="_blank" rel="noopener" data-paper="${paper.slug}" data-pages="${paper.pages}"${paper.audio ? ` data-audio="${audioUrl(paper)}"` : ""}>
        <span class="paper__pile">${sheets}</span>
        <span class="paper__name">${escapeHtml(paper.name)}</span>
        <span class="paper__description">${escapeHtml(paper.description)}</span>
        <span class="paper__meta">${escapeHtml(paper.tags[0])}, ${paper.pages} ${paper.wide ? "slide" : "page"}${paper.pages === 1 ? "" : "s"}</span>
      </a>`
}

/** Four small cards per row when they divide evenly, otherwise three, so no row is left half empty */
export const columnsFor = (count: number) => (count % 4 === 0 ? 4 : 3)

function renderLayer(layer: InsideLayer): string {
  const rock = ROCK[layer.id]
  if (!rock) throw new Error(`insidePage.ts has no rock colours for the layer "${layer.id}"`)
  const papers = layer.items.filter(isPaper)
  const cards = layer.items.filter((i) => !isPaper(i))
  const leads = cards.filter((i) => i.lead)
  const rest = cards.filter((i) => !i.lead)
  const grid = (items: InsideItem[], columns: number, kind: string) =>
    items.length ? `<div class="layer__${kind}" style="--columns:${columns}">${items.map(renderCard).join("")}</div>` : ""

  return `
    <section class="layer" id="${layer.id}" aria-labelledby="${layer.id}-title" style="--rock:${rock.base};--accent:${rock.accent}">
      ${ledgeHtml(layer.id)}
      ${edge(layer.id, rock)}
      <div class="layer__inner">
        <h2 class="layer__title" id="${layer.id}-title">${escapeHtml(layer.label)}</h2>
        <p class="layer__tagline">${escapeHtml(layer.tagline)}</p>
        ${papers.length ? `<div class="layer__papers${papers.length > 20 ? " layer__papers--many" : ""}">${papers.map(renderPaper).join("")}</div>` : ""}
        ${grid(leads, leads.length, "leads")}
        ${grid(rest, columnsFor(rest.length), "cards")}
      </div>
    </section>`
}

/** The broken edge where one layer of rock meets the one above it */
const edge = (id: string, rock: { base: string; light: string; dark: string }) =>
  `<div class="layer__edge">${facetsSvg({ id, ...rock, width: 1440, height: 96, columns: 18, rows: 2, ridge: (_u, random) => random() * 0.5 })}</div>`

/** Stalactites: the same facets hung upside down, with every second point pulled long */
function renderRoof(): string {
  let tooth = 0
  const ridge = (_u: number, random: () => number) => (tooth++ % 2 ? 0.05 + random() * 0.4 : 0.72 + random() * 0.12)
  return facetsSvg({ id: "roof", ...ROOF, width: 1440, height: 150, columns: 34, rows: 2, ridge })
}

export function renderInsideHtml(layers: readonly InsideLayer[]): string {
  return `
    ${layers.map(renderLayer).join("")}`
}

export const renderInsideMenuHtml = (layers: readonly InsideLayer[]) =>
  layers.map((l) => `<a href="#${l.id}">${escapeHtml(l.label)}</a>`).join("")

/** The top of the page: the roof of the cave and the door you came in by */
export const renderCaveHtml = () => `<div class="roof">${renderRoof()}</div>${renderEntrance()}`

export const renderLakeHtml = () =>
  `${ledgeHtml("lake")}<div class="layer__edge">${facetsSvg({ id: "lake", ...LAKE, width: 1440, height: 96, columns: 22, rows: 2, ridge: (_u, random) => 0.45 + random() * 0.12 })}</div>`

export const renderTrackHtml = (layers: readonly InsideLayer[]) =>
  renderTrack(
    layers.map(({ id }) => {
      if (!GEMS[id]) throw new Error(`insidePage.ts has no gem for the layer "${id}"`)
      return GEMS[id]
    }),
  )
