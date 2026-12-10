// Builds the extension icons from icons/source.png (transparent artwork): faint alpha noise is
// cleared, the artwork is cropped square, then scaled down in halving steps for crisp small sizes.
import { chromium } from "@playwright/test"
import { readFile, writeFile } from "node:fs/promises"

const src = `data:image/png;base64,${(await readFile("icons/source.png")).toString("base64")}`
const browser = await chromium.launch()
const page = await browser.newPage()
const out = await page.evaluate(async (src) => {
  const img = new Image()
  img.src = src
  await img.decode()
  const W = img.naturalWidth
  const H = img.naturalHeight
  const c = new OffscreenCanvas(W, H)
  const ctx = c.getContext("2d", { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(0, 0, W, H)
  const px = data.data
  // The artwork is already transparent; drop the faint alpha noise around it, then find its bounds.
  let minX = W, minY = H, maxX = 0, maxY = 0
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4
      if (px[i + 3] < 24) px[i + 3] = 0
      if (px[i + 3] > 160) {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y)
      }
    }
  }
  ctx.putImageData(data, 0, 0)
  const side = Math.max(maxX - minX, maxY - minY) + 24
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const sq = new OffscreenCanvas(512, 512)
  const sctx = sq.getContext("2d")
  sctx.imageSmoothingQuality = "high"
  sctx.drawImage(c, cx - side / 2, cy - side / 2, side, side, 0, 0, 512, 512)
  const result = {}
  const toUrl = async (canvas) => {
    const blob = await canvas.convertToBlob({ type: "image/png" })
    return new Uint8Array(await blob.arrayBuffer())
  }
  result[512] = Array.from(await toUrl(sq))
  for (const size of [128, 48, 32, 16]) {
    let cur = sq
    let s = 512
    while (s / 2 >= size) {
      const next = new OffscreenCanvas(s / 2, s / 2)
      const n = next.getContext("2d")
      n.imageSmoothingQuality = "high"
      n.drawImage(cur, 0, 0, s / 2, s / 2)
      cur = next
      s /= 2
    }
    if (s !== size) {
      const fin = new OffscreenCanvas(size, size)
      const f = fin.getContext("2d")
      f.imageSmoothingQuality = "high"
      f.drawImage(cur, 0, 0, size, size)
      cur = fin
    }
    result[size] = Array.from(await toUrl(cur))
  }
  return result
}, src)
for (const [size, bytes] of Object.entries(out)) await writeFile(`icons/icon-${size}.png`, Buffer.from(bytes))
await browser.close()
console.log("Icons written to icons/ (16, 32, 48, 128, 512)")
