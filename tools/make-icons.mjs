// Draws the extension icons in the book-cover style: a gold-veined sapphire marbled paper (the same
// GPU marbling as the covers, see src/marble.js), a gold frame, and a dark framed plate holding a
// gold crescent moon over an open book. Each size is drawn as vectors at its own size (only the
// paper is scaled), so the 16 and 32 px favicons stay crisp and readable on a dark tab strip.
// icons/source.png is the previous artwork, kept for reference.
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

  /** The emblem in a 100-unit box: a crescent moon above an open book. */
  function emblem(ctx, bold) {
    // Crescent: a disc with a second disc cut out of it.
    const moon = new OffscreenCanvas(100, 100)
    const m = moon.getContext("2d")
    m.fillStyle = "#000"
    m.beginPath()
    m.arc(50, 30, bold ? 22 : 19, 0, Math.PI * 2)
    m.fill()
    m.globalCompositeOperation = "destination-out"
    m.beginPath()
    m.arc(bold ? 60 : 59, bold ? 23 : 24, bold ? 19 : 17, 0, Math.PI * 2)
    m.fill()
    // Book: two pages curving up from the spine.
    const book = new Path2D()
    book.moveTo(50, 64)
    book.bezierCurveTo(40, 57, 25, 55, 10, 59)
    book.lineTo(10, 86)
    book.bezierCurveTo(25, 82, 40, 84, 50, 91)
    book.bezierCurveTo(60, 84, 75, 82, 90, 86)
    book.lineTo(90, 59)
    book.bezierCurveTo(75, 55, 60, 57, 50, 64)
    book.closePath()

    const art = new OffscreenCanvas(100, 100)
    const a = art.getContext("2d")
    a.drawImage(moon, 0, 0)
    a.fill(book)
    // Page lines and the spine, cut out of the gold (skipped at favicon sizes).
    a.globalCompositeOperation = "destination-out"
    a.lineCap = "round"
    a.lineWidth = bold ? 4.5 : 3
    a.beginPath()
    a.moveTo(50, 66)
    a.lineTo(50, 88)
    a.stroke()
    if (!bold) {
      a.lineWidth = 2.2
      for (const [y, d] of [[68, 0], [75, 1]]) {
        a.beginPath()
        a.moveTo(18, y + 1 - d)
        a.quadraticCurveTo(30, y - 3 - d, 43, y + 1)
        a.moveTo(82, y + 1 - d)
        a.quadraticCurveTo(70, y - 3 - d, 57, y + 1)
        a.stroke()
      }
    }
    // Colour it gold.
    a.globalCompositeOperation = "source-in"
    a.fillStyle = GOLD(a, 8, 92)
    a.fillRect(0, 0, 100, 100)
    // Shadow, then the art.
    ctx.save()
    ctx.shadowColor = "rgb(0 0 0 / 0.6)"
    ctx.shadowBlur = bold ? 0 : 4
    ctx.shadowOffsetY = bold ? 0 : 2
    ctx.drawImage(art, 0, 0, 100, 100)
    ctx.restore()
  }

  async function draw(S) {
    const c = new OffscreenCanvas(S, S)
    const ctx = c.getContext("2d")
    ctx.imageSmoothingQuality = "high"
    const small = S <= 32
    const k = S / 100 // 100-unit design grid
    const radius = (small ? 16 : 20) * k
    // Paper, clipped to a rounded square.
    rounded(ctx, 0, 0, S, S, radius)
    ctx.save()
    ctx.clip()
    ctx.drawImage(paper, 0, 1536 * 0.2, 1024, 1024, 0, 0, S, S)
    // Soft vignette so the plate reads at every size.
    const v = ctx.createRadialGradient(S / 2, S / 2, S * 0.2, S / 2, S / 2, S * 0.75)
    v.addColorStop(0, "rgb(6 8 30 / 0.05)")
    v.addColorStop(1, "rgb(6 8 30 / 0.45)")
    ctx.fillStyle = v
    ctx.fillRect(0, 0, S, S)
    ctx.restore()
    // Gold frame around the edge.
    const fw = Math.max(small ? 1.4 : 1, 3.2 * k)
    rounded(ctx, fw / 2, fw / 2, S - fw, S - fw, radius - fw / 2)
    ctx.lineWidth = fw
    ctx.strokeStyle = GOLD(ctx, 0, S)
    ctx.stroke()
    // Framed plate: dark navy, gold rule, then the emblem.
    const inset = (small ? 9 : 14) * k
    const pr = (small ? 9 : 12) * k
    rounded(ctx, inset, inset, S - 2 * inset, S - 2 * inset, pr)
    ctx.fillStyle = "rgb(8 12 40 / 0.86)"
    ctx.fill()
    if (!small) {
      ctx.lineWidth = Math.max(1, 1.6 * k)
      ctx.strokeStyle = GOLD(ctx, inset, S - inset)
      ctx.stroke()
      rounded(ctx, inset + 3.4 * k, inset + 3.4 * k, S - 2 * inset - 6.8 * k, S - 2 * inset - 6.8 * k, pr - 3 * k)
      ctx.lineWidth = Math.max(0.6, 0.6 * k)
      ctx.globalAlpha = 0.6
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    // Emblem centred in the plate.
    const box = S - 2 * inset - (small ? 2 : 14) * k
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
