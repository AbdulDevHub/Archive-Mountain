/**
 * Pure HTML-string renderers for the Inside The Mountain page. They run at build
 * time (see vite.config.ts), so the page works without JavaScript; inside/main.ts
 * only adds the paper reader and the highlighted layer in the menu.
 */
import { audioUrl, fileUrl, folderUrl, isPaper, pageUrl, pictureUrl, type InsideItem, type InsideLayer, type InsidePaper } from "../data/inside.ts"
import { escapeHtml } from "./directory.ts"
import { facetsSvg } from "./strata.ts"

/** The rock each layer is cut through, from the snowy top down to the beach */
const ROCK: Record<string, { base: string; light: string; dark: string; accent: string }> = {
  "course-projects": { base: "#edf4fa", light: "#ffffff", dark: "#c3d8ea", accent: "#2f6fe0" },
  papers: { base: "#d5ccc3", light: "#e6dfd8", dark: "#a99c90", accent: "#8a5f3c" },
  essays: { base: "#c9beb4", light: "#dbd2ca", dark: "#9c8f84", accent: "#7a5233" },
  labs: { base: "#bcb1a7", light: "#d0c6bd", dark: "#8f8379", accent: "#5b4bb5" },
  ai: { base: "#a9c795", light: "#c0d9ab", dark: "#7fa56e", accent: "#23724a" },
  backend: { base: "#c9e0a0", light: "#dcecb9", dark: "#9cc06f", accent: "#3a7220" },
  installable: { base: "#f4e0ae", light: "#fbeecb", dark: "#dcbf7c", accent: "#b1482f" },
}
const SEA = { base: "#8fdce0", light: "#c4f1ee", dark: "#5bbfd0" }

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

/** The first layer grows out of the peak, so it has no edge of its own */
const edge = (id: string, rock: { base: string; light: string; dark: string }) =>
  id === "course-projects"
    ? ""
    : `<div class="layer__edge">${facetsSvg({ id, ...rock, width: 1440, height: 96, columns: 18, rows: 2, ridge: (_u, random) => random() * 0.5 })}</div>`

/** The snowy summit the page descends from */
function renderPeak(): string {
  const ridge = (u: number, random: () => number) => {
    const main = Math.max(0, 1 - Math.abs(u - 0.7) / 0.34)
    const shoulder = Math.max(0, 1 - Math.abs(u - 0.34) / 0.3) * 0.24
    return 0.97 - Math.max(main * 0.95, shoulder) + (u === 0 || u === 1 ? 0 : random() * 0.05) * (1 - main)
  }
  return facetsSvg({ id: "peak", ...ROCK["course-projects"], width: 1440, height: 420, columns: 26, rows: 5, ridge })
}

export function renderInsideHtml(layers: readonly InsideLayer[]): string {
  return `
    <div class="peak">${renderPeak()}</div>
    ${layers.map(renderLayer).join("")}`
}

export const renderInsideMenuHtml = (layers: readonly InsideLayer[]) =>
  layers.map((l) => `<a href="#${l.id}">${escapeHtml(l.label)}</a>`).join("")

export const renderSeaHtml = () =>
  `<div class="layer__edge">${facetsSvg({ id: "sea", ...SEA, width: 1440, height: 96, columns: 22, rows: 2, ridge: (_u, random) => 0.3 + random() * 0.25 })}</div>`
