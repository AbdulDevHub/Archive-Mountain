// Draws the extension icons in the book-cover style: a gold-veined sapphire marbled paper (the same
// GPU marbling as the covers, see src/marble.js), a thin gold frame, and a gold full moon drawn straight
// on the paper. Each size is drawn as vectors at its own size (only the paper is scaled), so the 16 and
// 32 px favicons stay crisp. icons/source.png is the older artwork, kept for reference.
import { chromium } from "@playwright/test"
import { readFile, writeFile } from "node:fs/promises"
import { extname } from "node:path"

const TYPES = { ".js": "text/javascript", ".html": "text/html" }
const browser = await chromium.launch({
  args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : [])],
})
const page = await browser.newPage()
await page.route("http://mc.local/**", async (route) => {
  const path = new URL(route.request().url()).pathname
  if (path === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>icons</title>" })
  route.fulfill({ contentType: TYPES[extname(path)] || "application/octet-stream", body: await readFile(`.${path}`) })
})
await page.goto("http://mc.local/")

const out = await page.evaluate(async () => {
  const { marbleRecipe, renderMarble } = await import("/src/marble.js")
  // Sapphire (seed % 12 === 1), rolled "flow" bands: deep blue with bright gold veins.
  const blob = await renderMarble(marbleRecipe(1 + 12 * 9, "flow"), 1024, 1536)
  if (!blob) throw new Error("WebGL2 marbling unavailable")
  const paper = await createImageBitmap(blob)

  const GOLD = (ctx, y0, y1) => {
    const g = ctx.createLinearGradient(0, y0, 0, y1)
    g.addColorStop(0, "#fbe7a1")
    g.addColorStop(0.45, "#e2bd62")
    g.addColorStop(1, "#a8762c")
    return g
  }
  const rounded = (ctx, x, y, w, h, r) => {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
  }

  /** The emblem in a 100-unit box: a gold full moon with soft maria and a faint halo. */
  function emblem(ctx, small) {
    const cx = 50
    const cy = 50
    const R = 40
    // Halo.
    const halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.35)
    halo.addColorStop(0, "rgb(251 231 161 / 0.35)")
    halo.addColorStop(1, "rgb(251 231 161 / 0)")
    ctx.fillStyle = halo
    ctx.fillRect(0, 0, 100, 100)
    // Disc: lit from the upper left, deeper gold towards the lower right.
    const disc = ctx.createRadialGradient(cx - 14, cy - 16, 4, cx, cy, R)
    disc.addColorStop(0, "#fff3c4")
    disc.addColorStop(0.45, "#ecc96f")
    disc.addColorStop(1, "#a8762c")
    ctx.save()
    ctx.shadowColor = "rgb(4 6 24 / 0.8)"
    ctx.shadowBlur = small ? 1.5 : 5
    ctx.shadowOffsetY = small ? 0.5 : 2
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.fillStyle = disc
    ctx.fill()
    ctx.restore()
    // Maria (the dark seas), clipped to the disc; fewer and larger at favicon sizes.
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.clip()
    const seas = small
      ? [[40, 40, 11], [60, 56, 9]]
      : [[38, 38, 10], [55, 33, 6], [62, 52, 9], [44, 60, 7], [30, 55, 4], [66, 70, 4], [50, 47, 3]]
    for (const [x, y, r] of seas) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, "rgb(140 95 30 / 0.5)")
      g.addColorStop(0.7, "rgb(140 95 30 / 0.3)")
      g.addColorStop(1, "rgb(140 95 30 / 0)")
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    // Rim light.
    ctx.lineWidth = small ? 1.6 : 1.2
    ctx.strokeStyle = "rgb(255 240 190 / 0.55)"
    ctx.beginPath()
    ctx.arc(cx, cy, R - 0.6, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  async function draw(S) {
    const c = new OffscreenCanvas(S, S)
    const ctx = c.getContext("2d")
    ctx.imageSmoothingQuality = "high"
    const small = S <= 32
    const k = S / 100 // 100-unit design grid
    const radius = (small ? 16 : 20) * k
    // Paper, clipped to a rounded square: the calm patch the covers keep for their titles sits in the middle.
    rounded(ctx, 0, 0, S, S, radius)
    ctx.save()
    ctx.clip()
    ctx.drawImage(paper, 0, 164, 1024, 1024, 0, 0, S, S)
    // Darken the middle softly so the moon reads at every size.
    const v = ctx.createRadialGradient(S / 2, S / 2, S * 0.05, S / 2, S / 2, S * 0.7)
    v.addColorStop(0, "rgb(6 8 30 / 0.5)")
    v.addColorStop(0.6, "rgb(6 8 30 / 0.2)")
    v.addColorStop(1, "rgb(6 8 30 / 0.4)")
    ctx.fillStyle = v
    ctx.fillRect(0, 0, S, S)
    ctx.restore()
    // Gold frame around the edge.
    const fw = Math.max(small ? 1.2 : 1, 3 * k)
    rounded(ctx, fw / 2, fw / 2, S - fw, S - fw, radius - fw / 2)
    ctx.lineWidth = fw
    ctx.strokeStyle = GOLD(ctx, 0, S)
    ctx.stroke()
    // The moon, large and centred.
    const box = S * (small ? 0.92 : 0.78)
    ctx.save()
    ctx.translate((S - box) / 2, (S - box) / 2)
    ctx.scale(box / 100, box / 100)
    emblem(ctx, small)
    ctx.restore()
    const blob2 = await c.convertToBlob({ type: "image/png" })
    return Array.from(new Uint8Array(await blob2.arrayBuffer()))
  }

  const result = {}
  for (const size of [512, 128, 48, 32, 16]) result[size] = await draw(size)
  return result
})
for (const [size, bytes] of Object.entries(out)) await writeFile(`icons/icon-${size}.png`, Buffer.from(bytes))
await browser.close()
console.log("Icons written to icons/ (16, 32, 48, 128, 512)")
