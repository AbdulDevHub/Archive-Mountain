// Dev check: library at phone width (needs `npm run serve`).
import { chromium } from "@playwright/test"
import { fixtureFiles, makeOpfsFolder } from "../tests/helpers.mjs"
const out = process.argv[2] || "shots"
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
await page.goto("http://localhost:4180/")
await page.waitForFunction(() => document.body.classList.contains("ready"))
await makeOpfsFolder(page, "Midnight Stories", fixtureFiles("tests/fixtures/shelf"))
await page.evaluate(() => window.mc.library.openDirectory(window.__dirs["Midnight Stories"]))
await page.waitForTimeout(1400)
console.log("overflow px", await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.getElementById("libMain").scrollWidth - document.getElementById("libMain").clientWidth]))
await page.screenshot({ path: `${out}/phone-shelf.png` })
await page.keyboard.press("v")
await page.waitForTimeout(400)
await page.screenshot({ path: `${out}/phone-grid.png` })
await browser.close()
