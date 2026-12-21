// Dev check: library load, 80k-word book open, page turns and relayout timings. Needs `npm run serve`.
import { chromium } from "@playwright/test"
import { fixtureFiles, makeOpfsFolder } from "../tests/helpers.mjs"
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on("pageerror", (e) => console.log("ERR", e.message))
await page.goto("http://localhost:4180/")
await page.waitForFunction(() => document.body.classList.contains("ready"))
await makeOpfsFolder(page, "Lib", fixtureFiles("tests/fixtures/library"))
let t = Date.now()
await page.evaluate(() => window.mc.library.openDirectory(window.__dirs.Lib))
console.log("library load ms", Date.now() - t)
const stories = await page.evaluate(() => window.mc.library.lib.stories.map((s) => [s.title, s.wordCount, s.chapters.length, !!s.profile]))
console.log(stories)
t = Date.now()
const r = await page.evaluate(async () => {
  const s = window.mc.library.lib.stories.find((x) => x.title === "Cartographer of Ash")
  const t0 = performance.now()
  await window.mc.reader.openReader(s)
  const t1 = performance.now()
  const st = window.mc.reader.state
  // time page turns without animation settle
  const t2 = performance.now()
  for (let i = 0; i < 20; i++) window.mc.reader.turn(1)
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  const t3 = performance.now()
  return { open: t1 - t0, cols: st.cols, turns20: t3 - t2, page: st.page }
})
console.log(r)
// relayout cost
const rl = await page.evaluate(async () => {
  const t0 = performance.now()
  window.mc.reader.changeFont(1)
  await new Promise((r) => setTimeout(r, 50))
  await document.fonts.ready
  await new Promise((r) => requestAnimationFrame(r))
  return { relayout: performance.now() - t0, page: window.mc.reader.state.page, cols: window.mc.reader.state.cols }
})
console.log(rl)
await page.evaluate(() => window.mc.reader.changeFont(-1))
await browser.close()
