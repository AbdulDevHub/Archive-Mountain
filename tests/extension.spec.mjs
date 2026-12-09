import { test, expect, chromium } from "@playwright/test"
import path from "node:path"

// Loads the folder as an unpacked MV3 extension and opens its page from the toolbar action's URL.
test("runs as a Chrome extension page without errors", async () => {
  const ext = path.resolve(".")
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
  })
  let [worker] = context.serviceWorkers()
  worker ||= await context.waitForEvent("serviceworker")
  const id = new URL(worker.url()).host
  const page = await context.newPage()
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  await page.goto(`chrome-extension://${id}/index.html`)
  await page.waitForFunction(() => document.body.classList.contains("ready"))
  await expect(page.locator("#empty h1")).toBeVisible()
  expect(await page.evaluate(() => typeof window.showDirectoryPicker)).toBe("function")
  expect(errors).toEqual([])
  await context.close()
})
