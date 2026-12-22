#!/usr/bin/env node
/**
 * Gives every gallery project a search description and a share preview (title, text and picture),
 * using what Gallery/projects.json already says about it. build.sh runs this last, on _site/ only,
 * so project folders stay free of generated tags. A tag the page already has is left alone.
 *
 * Usage: node Gallery/tools/add-share-tags.mjs <siteDir>
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

const SITE = "https://archive-mountain.netlify.app"

const escapeHtml = (text) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
/** Same result as toSiteUrl() + absoluteUrl() in Gallery/src/data */
const toUrl = (path) => SITE + "/" + path.replace(/^\//, "").split("/").map(encodeURIComponent).join("/")

export function addShareTags(html, project) {
  const tags = [
    ["name", "description", `${project.description}.`],
    ["property", "og:type", "website"],
    ["property", "og:site_name", "Archive Mountain"],
    ["property", "og:title", project.name],
    ["property", "og:description", `${project.description}.`],
    ["property", "og:url", toUrl(project.href)],
    ["property", "og:image", toUrl(project.image)],
    ["name", "twitter:card", "summary_large_image"],
  ]
  const missing = tags.filter(([kind, key]) => !new RegExp(`<meta[^>]*\\b${kind}=["']?${key}["'\\s/>]`, "i").test(html))
  const lines = missing.map(([kind, key, value]) => `<meta ${kind}="${key}" content="${escapeHtml(value)}">`)
  // Function form: a "$" in a description must not be read as a replacement pattern
  return html.replace(/<\/head>/i, (end) => `${lines.join("\n")}\n${end}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const site = process.argv[2]
  if (!site) {
    console.error("Usage: node add-share-tags.mjs <siteDir>")
    process.exit(1)
  }
  const projects = JSON.parse(readFileSync(new URL("../projects.json", import.meta.url), "utf8"))
  let done = 0
  for (const project of projects) {
    if (/^https?:/.test(project.href)) continue // hosted elsewhere
    const page = join(site, project.href.endsWith("/") ? `${project.href}index.html` : project.href)
    if (!existsSync(page)) throw new Error(`add-share-tags: "${page}" does not exist`)
    const html = readFileSync(page, "utf8")
    if (!/<\/head>/i.test(html)) throw new Error(`add-share-tags: "${page}" has no </head>`)
    writeFileSync(page, addShareTags(html, project))
    done++
  }
  console.log(`add-share-tags: ${done} pages checked`)
}
