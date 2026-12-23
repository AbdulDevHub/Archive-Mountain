// Screenshots of the main screens with generated stories. Needs `npm run serve` running.
// Usage: node tools/make-shots.mjs [outDir]
import { chromium } from "@playwright/test"
import { mkdir } from "node:fs/promises"
import { fixtureFiles, makeOpfsFolder } from "../tests/helpers.mjs"

const out = process.argv[2] || "shots"
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : [])] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on("pageerror", (e) => errors.push(e.message))
page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
await page.goto("http://localhost:4180/")
await page.waitForFunction(() => document.body.classList.contains("ready"))
await page.waitForTimeout(1500) // home covers and the scene
await page.screenshot({ path: `${out}/empty.png` })

await page.click("#demoBtn")
await page.waitForSelector(".sb")
await page.waitForTimeout(1500)
await page.locator(".sb").nth(7).hover()
await page.waitForTimeout(1800)
await page.screenshot({ path: `${out}/demo.png` })
// Listening, with the tests' stand-in voice.
await page.evaluate(() => {
  window.mc.tts.config.worker = "/tests/fake-voice-worker.js"
  window.mc.tts.config.fake = { downloaded: true }
  Object.assign(window.mc.settings, { engine: "wasm", listenTip: true })
  return window.mc.reader.openReader(window.mc.library.lib.stories.find((s) => s.title === "The Open Window"))
})
await page.evaluate(() => window.mc.reader.goToPage(6))
await page.keyboard.press("l")
await page.waitForTimeout(1500)
await page.screenshot({ path: `${out}/reader-listen.png` })
await page.keyboard.press("Escape")
await page.click("#homeBtn")

// A generated "ambience" video: a slow warm gradient, recorded in the page.
await page.evaluate(async () => {
  const canvas = Object.assign(document.createElement("canvas"), { width: 640, height: 360 })
  const ctx = canvas.getContext("2d")
  const rec = new MediaRecorder(canvas.captureStream(24), { mimeType: "video/webm" })
  const chunks = []
  rec.ondataavailable = (e) => chunks.push(e.data)
  rec.start()
  for (let i = 0; i < 30; i++) {
    const g = ctx.createRadialGradient(420, 260, 10, 320, 200, 420)
    g.addColorStop(0, "#f0a45a")
    g.addColorStop(0.35, "#7a3f2a")
    g.addColorStop(1, "#120c14")
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 640, 360)
    for (let k = 0; k < 40; k++) {
      ctx.fillStyle = "rgba(255,220,160," + (0.05 + ((k * 37 + i) % 10) / 60) + ")"
      ctx.beginPath()
      ctx.arc((k * 97) % 640, (k * 53 + i * 2) % 360, 2 + (k % 4), 0, 7)
      ctx.fill()
    }
    await new Promise((r) => setTimeout(r, 40))
  }
  rec.stop()
  await new Promise((r) => (rec.onstop = r))
  const root = await navigator.storage.getDirectory()
  const dir = await root.getDirectoryHandle("Ambience", { create: true })
  const fh = await dir.getFileHandle("Hearth.webm", { create: true })
  const w = await fh.createWritable()
  await w.write(new Blob(chunks, { type: "video/webm" }))
  await w.close()
  await window.mc.ambience.useFolder(dir)
})

await makeOpfsFolder(page, "Midnight Stories", fixtureFiles("tests/fixtures/shelf"))
await page.evaluate(() => window.mc.library.openDirectory(window.__dirs["Midnight Stories"]))
await page.waitForSelector(".sb")
await page.waitForTimeout(1500)
// Hover a book: it slides out, turns to show its cover and fills the preview.
await page.locator(".sb").nth(5).hover()
await page.waitForTimeout(1800)
await page.screenshot({ path: `${out}/shelf.png` })

await page.click("#viewGrid")
await page.waitForTimeout(2500)
await page.screenshot({ path: `${out}/grid.png` })
await page.click("#viewShelf")

const t0 = Date.now()
await page.click("#pvRead")
await page.waitForFunction(() => window.mc.reader.state.laidOut)
console.log("open+layout ms", Date.now() - t0, "pages", await page.evaluate(() => window.mc.reader.state.cols))
await page.waitForTimeout(2200)
await page.screenshot({ path: `${out}/reader-open.png` })
await page.keyboard.press("ArrowRight")
await page.waitForTimeout(350)
await page.screenshot({ path: `${out}/reader-flip.png` })
await page.waitForTimeout(600)
await page.keyboard.press("ArrowRight")
await page.waitForTimeout(900)
await page.screenshot({ path: `${out}/reader-light.png` })
// Drag the right page half way over, as with a mouse.
const box = await page.locator("#book").boundingBox()
await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.5)
await page.mouse.down()
for (let i = 1; i <= 10; i++) await page.mouse.move(box.x + box.width * (0.9 - i * 0.028), box.y + box.height * 0.5 - i * 2)
await page.waitForTimeout(100)
await page.screenshot({ path: `${out}/reader-drag.png` })
await page.mouse.up()
await page.waitForTimeout(900)
await page.keyboard.press("t")
await page.waitForTimeout(300)
await page.screenshot({ path: `${out}/reader-dark.png` })
await page.keyboard.press("t")
await page.keyboard.press("Home")
await page.waitForTimeout(1200)
await page.screenshot({ path: `${out}/reader-cover.png` })
await page.keyboard.press("End")
await page.waitForTimeout(1200)
await page.screenshot({ path: `${out}/reader-back.png` })
await page.keyboard.press("t")
await page.setViewportSize({ width: 600, height: 900 })
await page.waitForTimeout(800)
await page.screenshot({ path: `${out}/reader-narrow.png` })
await page.keyboard.press("t")
await browser.close()
if (errors.length) console.log("Errors:", errors)
console.log(`Screenshots in ${out}/`)
