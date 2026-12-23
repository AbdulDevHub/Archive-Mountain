import { test, expect } from "@playwright/test"
import { openApp, openFixtureLibrary, makeOpfsFolder } from "./helpers.mjs"

const titles = (page, sel) => page.locator(sel).evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")))

test("parser: frontmatter, chapters, taglines and fallbacks", async ({ page }) => {
  await openApp(page)
  const r = await page.evaluate(async () => {
    const { parseStory, splitChapterHeading } = await import("/src/story.js")
    const example = parseStory("---\ntitle: title here\nauthor: author here\ndescription: description here\n---\n\n## Chapter 1 - Something Something\n\n### Tagline text here\n\nStory text goes here\n", "example.md")
    const bare = parseStory("Just *some* words -- here.\n\n* * *\n\nMore.", "My Draft.md")
    const h1 = parseStory("# Real Title\n\n## Part One\n\nText.", "x.md")
    return {
      example: { title: example.title, author: example.author, description: example.description, chapters: example.chapters, words: example.wordCount },
      bare: { title: bare.title, author: bare.author, chapters: bare.chapters.length, html: bare.blocks.map((b) => b.html) },
      h1: { title: h1.title, chapters: h1.chapters },
      split: [splitChapterHeading("Chapter 12: The Fall"), splitChapterHeading("Prologue"), splitChapterHeading("The Fall - Part Two")],
    }
  })
  expect(r.example).toMatchObject({ title: "title here", author: "author here", description: "description here", words: 11 })
  expect(r.example.chapters).toEqual([{ label: "Chapter 1", name: "Something Something", tagline: "Tagline text here", block: 0 }])
  expect(r.bare.title).toBe("My Draft")
  expect(r.bare.author).toBe("Unknown author")
  expect(r.bare.chapters).toBe(0)
  expect(r.bare.html[0]).toBe('<p class="first">Just <em>some</em> words—here.</p>')
  expect(r.bare.html[1]).toContain("scene")
  expect(r.h1.title).toBe("Real Title")
  expect(r.h1.chapters[0]).toMatchObject({ label: "Part One", name: "" })
  expect(r.split).toEqual([
    { label: "Chapter 12", name: "The Fall" },
    { label: "Prologue", name: "" },
    { label: "", name: "The Fall - Part Two" },
  ])
})

test("covers are stable per story and pick a series by word count", async ({ page }) => {
  await openApp(page)
  const r = await page.evaluate(async () => {
    const { design, coverHTML, spineAuthor } = await import("/src/covers.js")
    const mk = (title, wordCount) => ({ title, author: "A", wordCount })
    const a = coverHTML(mk("Same", 5000)).replace(/id="g\d+"|url\(#g\d+\)/g, "")
    const b = coverHTML(mk("Same", 5000)).replace(/id="g\d+"|url\(#g\d+\)/g, "")
    return {
      same: a === b,
      series: [1000, 7500, 20000, 80000].map((w) => design(mk("T" + w, w)).series.name),
      authors: ["Ada Marlowe", "Arthur Conan Doyle", "J.R.R. Tolkien", "Martin Luther King Jr.", "Unknown author"].map(spineAuthor),
      thin: design(mk("x", 1000)).thickness,
      thick: design(mk("y", 80000)).thickness,
    }
  })
  expect(r.same).toBe(true)
  expect(r.authors).toEqual(["Ada Marlowe", "A. C. Doyle", "J.R.R. Tolkien", "M. L. King Jr.", "Unknown author"])
  expect(r.series).toEqual(["Short Story", "Novelette", "Novella", "Novel"])
  expect(r.thick).toBeGreaterThan(r.thin + 30)
})

test("library loads stories at the root and matches author pictures", async ({ page }) => {
  const errors = await openApp(page)
  await openFixtureLibrary(page)
  await expect(page.locator(".sb")).toHaveCount(5)
  // The logo goes Home, which offers the way back to the open library.
  await page.click("#homeBtn")
  await expect(page.locator("#empty")).toBeVisible()
  await expect(page.locator("#backToLibBtn")).toHaveText("Back To Stories (5)")
  await page.click("#backToLibBtn")
  await expect(page.locator("#shelfView")).toBeVisible()
  const info = await page.evaluate(() => Object.fromEntries(window.mc.library.lib.stories.map((s) => [s.title, { words: s.wordCount, profile: !!s.profile, chapters: s.chapters.length }])))
  expect(Object.keys(info).sort()).toEqual(["Cartographer of Ash", "Salt and Starlight", "The Lantern Keeper", "The Long Quiet", "untitled draft"])
  expect(info["Cartographer of Ash"].profile).toBe(true) // "Ada Marlowe.png"
  expect(info["Salt and Starlight"].profile).toBe(true) // "ines duarte.png" (case-insensitive)
  expect(info["The Long Quiet"].profile).toBe(false)
  expect(info["The Long Quiet"].chapters).toBe(0)
  expect(info["untitled draft"].words).toBe(3000)
  expect(info["Cartographer of Ash"].words).toBeGreaterThan(79000)

  // Preview shows the selected book with its author picture.
  await expect(page.locator("#preview .pv-title")).toBeVisible()
  // Hovering a spine pulls the book out and shows it in the preview.
  await page.locator(".sb", { hasText: "Salt and Starlight" }).hover()
  await expect(page.locator("#preview .pv-title")).toHaveText("Salt and Starlight")
  await expect(page.locator(".sb.out .sb-cover .cover")).toHaveCount(1)
  // Leaving the shelf slides it back in; the preview keeps it.
  await page.mouse.move(5, 5)
  await expect(page.locator(".sb.out")).toHaveCount(0)
  await expect(page.locator("#preview .pv-title")).toHaveText("Salt and Starlight")
  await expect(page.locator("#preview img.avatar")).toBeVisible()

  await page.click("#viewGrid")
  await expect(page.locator(".card")).toHaveCount(5)
  await page.keyboard.press("v")
  await expect(page.locator(".sb")).toHaveCount(5)
  expect(errors).toEqual([])
})

test("the demo library shows every cover series and leaves your own folder remembered", async ({ page }) => {
  const errors = await openApp(page)
  await openFixtureLibrary(page)
  await page.click("#homeBtn")
  await page.click("#demoBtn")
  await expect(page.locator(".sb")).toHaveCount(9)
  const r = await page.evaluate(async () => {
    const { lib, readStoryText } = window.mc.library
    const { storyMeta } = await import("/src/story.js")
    const { design } = await import("/src/covers.js")
    const { db } = await import("/src/db.js")
    const stale = []
    for (const s of lib.stories) {
      const meta = storyMeta(await readStoryText(s), s.fileName)
      if (JSON.stringify(meta) !== JSON.stringify(Object.fromEntries(Object.keys(meta).map((k) => [k, s[k]])))) stale.push(s.fileName)
    }
    return { stale, series: [...new Set(lib.stories.map((s) => design(s).series.name))].sort(), remembered: (await db.get("kv", "libraryRoot")).name }
  })
  expect(r).toEqual({ stale: [], series: ["Novel", "Novelette", "Novella", "Short Story"], remembered: "Stories" })

  await page.locator(".sb", { hasText: "The Open Window" }).click()
  await page.waitForFunction(() => window.mc.reader.state.laidOut && !window.mc.reader.state.flip)
  await page.keyboard.press("ArrowRight")
  await page.waitForFunction(() => !window.mc.reader.state.flip)
  await expect(page.locator(".pg-r .titlepage h1")).toHaveText("The Open Window")
  await page.keyboard.press("Escape")
  await page.click("#homeBtn")
  await expect(page.locator("#backToLibBtn")).toHaveText("Back To Demo Library (9)")
  expect(errors).toEqual([])
})

test("a browser that can't open folders says so and still offers the demo", async ({ page }) => {
  await page.addInitScript(() => {
    delete window.showDirectoryPicker
    delete window.showOpenFilePicker
  })
  const errors = await openApp(page)
  await expect(page.getByText("open this page in Chrome on a computer")).toBeVisible()
  await expect(page.locator(".home-drop")).toBeHidden()
  await page.click("#demoBtn")
  await expect(page.locator(".sb")).toHaveCount(9)
  expect(errors).toEqual([])
})

test("sorting by name, word count and last read, plus search", async ({ page }) => {
  await openApp(page)
  await openFixtureLibrary(page)
  await page.click("#viewGrid")
  await page.selectOption("#sortSelect", "name")
  expect(await titles(page, ".card")).toEqual([
    "Cartographer of Ash by Ada Marlowe",
    "Salt and Starlight by Ines Duarte",
    "The Lantern Keeper by Ada Marlowe",
    "The Long Quiet by Theo Lind",
    "untitled draft by Unknown author",
  ])
  await page.selectOption("#sortSelect", "words")
  expect((await titles(page, ".card")).map((t) => t.split(" by ")[0])).toEqual(["Cartographer of Ash", "The Long Quiet", "Salt and Starlight", "untitled draft", "The Lantern Keeper"])
  await page.click("#sortDir")
  expect((await titles(page, ".card"))[0]).toContain("The Lantern Keeper")

  await page.evaluate(async () => {
    const { saveProgress } = window.mc.library
    await saveProgress("The Long Quiet.md", { block: 3, pct: 0.1, lastRead: Date.now() - 60_000 })
    await saveProgress("untitled draft.md", { block: 1, pct: 0.5, lastRead: Date.now() })
  })
  await page.selectOption("#sortSelect", "lastRead")
  const order = (await titles(page, ".card")).map((t) => t.split(" by ")[0])
  expect(order.slice(0, 2)).toEqual(["untitled draft", "The Long Quiet"])

  await page.fill("#search", "marlowe")
  await expect(page.locator(".card")).toHaveCount(2)
  await page.fill("#search", "zzz")
  await expect(page.locator("#noResults")).toBeVisible()
})

test("reader: inside cover, page turns, themes and progress that resumes", async ({ page }) => {
  const errors = await openApp(page)
  await openFixtureLibrary(page)
  await page.locator(".sb", { hasText: "The Lantern Keeper" }).hover()
  await expect(page.locator("#preview .pv-title")).toHaveText("The Lantern Keeper")
  await page.click("#pvRead")
  await expect(page.locator("#reader")).toBeVisible()
  await page.waitForFunction(() => window.mc.reader.state.laidOut)
  await page.waitForFunction(() => window.mc.reader.state.laidOut && !window.mc.reader.state.flip, null, { timeout: 20_000 })
  // A new book waits shut on its cover until it is turned.
  await expect(page.locator("#book")).toHaveAttribute("data-closed", "front")
  await page.keyboard.press("ArrowRight")
  await page.waitForFunction(() => !window.mc.reader.state.flip)
  // Inside front cover carries the author picture; the title page faces it.
  await expect(page.locator(".pg-l .endpaper img")).toBeVisible({ timeout: 4000 })
  await expect(page.locator(".pg-r .titlepage h1")).toHaveText("The Lantern Keeper")

  await page.keyboard.press("ArrowRight")
  await page.waitForTimeout(900)
  await expect(page.locator(".pg-l .flow--page .chapter .ch-name")).toBeVisible()
  await expect(page.locator(".pg-l .ch-tag")).toBeVisible()
  await expect(page.locator("#rPage")).toContainText("Pages 1–2")

  await page.keyboard.press("t")
  await expect(page.locator("#reader")).toHaveAttribute("data-page", "dark")
  await page.keyboard.press("t")
  await expect(page.locator("#reader")).toHaveAttribute("data-page", "light")

  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("ArrowRight")
  await page.waitForFunction(() => !window.mc.reader.state.flip)
  const at = await page.evaluate(() => window.mc.reader.state.page)
  expect(at).toBeGreaterThan(2)
  await page.keyboard.press("Escape")
  await expect(page.locator("#reader")).toBeHidden()
  const saved = await page.evaluate(() => window.mc.library.progressOf("The Lantern Keeper.md"))
  expect(saved.block).toBeGreaterThan(0)
  expect(saved.lastRead).toBeGreaterThan(Date.now() - 60_000)
  await expect(page.locator("#preview .pv-progress")).not.toContainText("Not started")

  // Reopen: resumes at the same page.
  await page.click("#pvRead")
  await page.waitForFunction(() => window.mc.reader.state.laidOut)
  expect(await page.evaluate(() => window.mc.reader.state.page)).toBe(at)
  expect(errors).toEqual([])
})

test("the book opens on its front cover and closes on its back cover", async ({ page }) => {
  const errors = await openApp(page)
  await openFixtureLibrary(page)
  await page.locator(".sb", { hasText: "The Lantern Keeper" }).hover()
  await page.click("#pvRead")
  await page.waitForFunction(() => window.mc.reader.state.laidOut && !window.mc.reader.state.flip, null, { timeout: 20_000 })
  // Home: the shut book, cover alone on the right, centred.
  await page.keyboard.press("Home")
  await expect(page.locator("#book")).toHaveAttribute("data-closed", "front")
  await expect(page.locator(".pg-r")).toHaveAttribute("data-kind", "cover")
  await expect(page.locator(".pg-r .cover-title")).toHaveText("The Lantern Keeper")
  await expect(page.locator("#rPage")).toContainText("Cover")
  await expect(page.locator("#turnPrev")).toBeDisabled()
  // Turning the cover opens the book onto the inside cover and title page.
  await page.keyboard.press("ArrowRight")
  await page.waitForFunction(() => !window.mc.reader.state.flip)
  await expect(page.locator("#book")).toHaveAttribute("data-closed", "")
  await expect(page.locator(".pg-r .titlepage")).toBeVisible()
  // End: the back cover, alone on the left, after the inside back cover.
  await page.keyboard.press("End")
  await expect(page.locator("#book")).toHaveAttribute("data-closed", "back")
  await expect(page.locator(".pg-l")).toHaveAttribute("data-kind", "back")
  await expect(page.locator("#turnNext")).toBeDisabled()
  await page.keyboard.press("ArrowLeft")
  await page.waitForFunction(() => !window.mc.reader.state.flip)
  await expect(page.locator(".pg-r")).toHaveAttribute("data-kind", "end")
  await expect(page.locator(".pg-r .ep-end")).toHaveText("The End")
  expect(errors).toEqual([])
})

test("pagination of an 80k-word book covers every block, page by page", async ({ page }) => {
  await openApp(page)
  await openFixtureLibrary(page)
  await page.evaluate(() => window.mc.reader.openReader(window.mc.library.lib.stories.find((s) => s.title === "Cartographer of Ash")))
  await page.waitForFunction(() => window.mc.reader.state.laidOut)
  const r = await page.evaluate(() => {
    const st = window.mc.reader.state
    const th = parseFloat(getComputedStyle(document.getElementById("reader")).getPropertyValue("--th"))
    let ok = true
    const problems = []
    for (let c = 1; c < st.colInfo.length; c++) {
      const prev = st.colInfo[c - 1]
      const cur = st.colInfo[c]
      // Each page starts where the previous ended: same block continued, or the next block.
      if (!(cur.start === prev.end || cur.start === prev.end + 1)) ok = false, problems.push(["gap", c])
      if (cur.start === prev.end && cur.offset <= 0) ok = false, problems.push(["offset", c])
      if (cur.bottom > th + 1) ok = false, problems.push(["overflow", c, cur.bottom, th])
    }
    return { ok, problems: problems.slice(0, 5), cols: st.cols, last: st.colInfo.at(-1).end, blocks: st.blockHtml.length }
  })
  expect(r.problems).toEqual([])
  expect(r.ok).toBe(true)
  expect(r.last).toBe(r.blocks - 1)
  expect(r.cols).toBeGreaterThan(300)

  // Jump deep, turn quickly, change text size: the same passage stays in view.
  await page.evaluate(() => window.mc.reader.goToPage(200))
  const anchor = await page.evaluate(() => window.mc.reader.state.colInfo[window.mc.reader.state.page - 2].start)
  await page.keyboard.press("=")
  await page.waitForFunction((a) => {
    const st = window.mc.reader.state
    const left = st.colInfo[st.page - 2]
    const right = st.colInfo[st.page - 1] || left
    return left.start <= a && right.end >= a && getComputedStyle(document.getElementById("reader")).getPropertyValue("--fs") === "19px"
  }, anchor)
  await page.keyboard.press("-")
})

test("single page on narrow windows, with the same reading position", async ({ page }) => {
  await openApp(page)
  await openFixtureLibrary(page)
  await page.evaluate(() => window.mc.reader.openReader(window.mc.library.lib.stories.find((s) => s.title === "Salt and Starlight")))
  await page.waitForFunction(() => window.mc.reader.state.laidOut)
  await page.evaluate(() => window.mc.reader.goToPage(20))
  const anchor = await page.evaluate(() => window.mc.reader.state.colInfo[18].start)
  await page.setViewportSize({ width: 600, height: 900 })
  await page.waitForFunction(() => !window.mc.reader.state.spread)
  await expect(page.locator("#book")).toHaveClass(/single/)
  await page.waitForTimeout(300)
  const r = await page.evaluate(() => {
    const st = window.mc.reader.state
    const c = st.colInfo[st.page - 2]
    return { start: c.start, end: c.end }
  })
  expect(r.start).toBeLessThanOrEqual(anchor)
  expect(r.end).toBeGreaterThanOrEqual(anchor)
  await page.keyboard.press("ArrowRight")
  await page.waitForTimeout(900)
  await expect(page.locator(".pg-r")).toHaveAttribute("data-kind", "flow")
})

test("a single markdown file opens straight into the reader", async ({ page }) => {
  const errors = await openApp(page)
  await page.evaluate(async () => {
    const text = await (await fetch("/tests/fixtures/library/The%20Lantern%20Keeper.md")).text()
    const story = await window.mc.library.storyFromFile(new File([text], "The Lantern Keeper.md", { type: "text/markdown" }))
    await window.mc.reader.openReader(story)
  })
  await page.waitForFunction(() => window.mc.reader.state.laidOut)
  await page.waitForFunction(() => window.mc.reader.state.laidOut && !window.mc.reader.state.flip, null, { timeout: 20_000 })
  await page.keyboard.press("ArrowRight")
  await page.waitForFunction(() => !window.mc.reader.state.flip)
  await expect(page.locator(".pg-r .titlepage h1")).toHaveText("The Lantern Keeper")
  await expect(page.locator(".pg-l .endpaper .monogram")).toHaveText("AM")
  await page.keyboard.press("Escape")
  await expect(page.locator("#empty")).toBeVisible()
  expect(errors).toEqual([])
})

test("ambience plays a video from the chosen folder behind the book", async ({ page }) => {
  await openApp(page)
  // Record a short webm in the page (no binary fixtures needed) and put it in an OPFS folder.
  await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 64, height: 36 })
    const ctx = canvas.getContext("2d")
    const rec = new MediaRecorder(canvas.captureStream(15), { mimeType: "video/webm" })
    const chunks = []
    rec.ondataavailable = (e) => chunks.push(e.data)
    rec.start()
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = `hsl(${i * 30} 60% 40%)`
      ctx.fillRect(0, 0, 64, 36)
      await new Promise((r) => setTimeout(r, 60))
    }
    rec.stop()
    await new Promise((r) => (rec.onstop = r))
    const root = await navigator.storage.getDirectory()
    const dir = await root.getDirectoryHandle("Ambience", { create: true })
    const fh = await dir.getFileHandle("Cozy Cottage.webm", { create: true })
    const w = await fh.createWritable()
    await w.write(new Blob(chunks, { type: "video/webm" }))
    await w.close()
    await window.mc.ambience.useFolder(dir)
  })
  await openFixtureLibrary(page)
  await page.click("#pvRead")
  await page.waitForFunction(() => window.mc.reader.state.laidOut)
  await expect.poll(() => page.evaluate(() => document.getElementById("ambVideo").getAttribute("src") || "")).toContain("blob:")
  await page.keyboard.press("a")
  await expect(page.locator("#ambPanel")).toBeVisible()
  await expect(page.locator("#ambSelect")).toHaveValue("file:Cozy Cottage.webm")
  await page.keyboard.press("m")
  expect(await page.evaluate(() => document.getElementById("ambVideo").muted)).toBe(true)
  await page.keyboard.press("m")
  // A video that has gone from the folder leaves the scene as it was.
  await page.selectOption("#ambSelect", "builtin:gradient")
  await page.evaluate(() => (window.mc.ambience.ambienceState.files[0] = { name: "Cozy Cottage.webm", getFile: () => Promise.reject(new Error("gone")) }))
  await page.selectOption("#ambSelect", "file:Cozy Cottage.webm")
  await expect(page.locator("#ambNote")).toContainText("no longer in the folder")
  await expect(page.locator("#ambSelect")).toHaveValue("builtin:gradient")
  await expect(page.locator("#ambGradient")).toBeVisible()
  await page.selectOption("#ambSelect", "builtin:cozy-cottage")
  await page.locator("#ambSelect").blur()
  await page.keyboard.press("Escape") // closes the panel first
  await expect(page.locator("#ambPanel")).toBeHidden()
  await page.keyboard.press("Escape")
  await expect.poll(() => page.evaluate(() => document.getElementById("ambVideo").paused)).toBe(true)
})

test("the last folder reopens on the next visit", async ({ page }) => {
  await openApp(page)
  await openFixtureLibrary(page)
  await page.reload()
  await page.waitForFunction(() => document.body.classList.contains("ready"))
  await expect(page.locator(".sb")).toHaveCount(5)
})

test("an OPFS folder with only a profile folder shows the empty state", async ({ page }) => {
  await openApp(page)
  await makeOpfsFolder(page, "Empty", [["profile/x.png", "/icons/icon-16.png"]])
  await page.evaluate(() => window.mc.library.openDirectory(window.__dirs.Empty))
  await expect(page.locator("#empty")).toBeVisible()
})

test("paragraphs after a scene break carry their own no-indent class", async ({ page }) => {
  await openApp(page)
  const html = await page.evaluate(async () => {
    const { parseStory } = await import("/src/story.js")
    return parseStory("One.\n\nTwo.\n\n* * *\n\nThree.\n\n~~~\n\nFour.", "x.md").blocks.map((b) => b.html)
  })
  expect(html.slice(0, 6)).toEqual(['<p class="first">One.</p>', "<p>Two.</p>", expect.stringContaining("scene"), '<p class="noindent">Three.</p>', expect.stringContaining("scene"), '<p class="noindent">Four.</p>'])
})

test("closing while a big book is still loading leaves no errors", async ({ page }) => {
  const errors = await openApp(page)
  await openFixtureLibrary(page)
  await page.evaluate(async () => {
    const s = window.mc.library.lib.stories.find((x) => x.title === "Cartographer of Ash")
    const p = window.mc.reader.openReader(s)
    await new Promise((r) => setTimeout(r, 30))
    window.mc.reader.closeReader()
    await p
    await new Promise((r) => setTimeout(r, 300))
  })
  await expect(page.locator("#reader")).toBeHidden()
  expect(errors).toEqual([])
})

test("marbled papers render for covers and the book's back", async ({ page }) => {
  const errors = await openApp(page)
  await openFixtureLibrary(page)
  const quality = await page.evaluate(async () => (await import("/src/marble.js")).marbleQuality())
  test.skip(quality === "none", "no WebGL2 in this browser")
  // The preview's front cover gets its paper image once it is rendered.
  await expect(page.locator("#preview .cover-art.ready")).toHaveCount(1, { timeout: 15_000 })
  const size = await page.locator("#preview .cover-art").evaluate((img) => [img.naturalWidth, img.naturalHeight])
  expect(size[1] / size[0]).toBeCloseTo(1.5, 1)
  // Same story → same recipe; different patterns per series.
  const r = await page.evaluate(async () => {
    const m = await import("/src/marble.js")
    return { same: JSON.stringify(m.marbleRecipe(42, "stone")) === JSON.stringify(m.marbleRecipe(42, "stone")), kinds: ["rings", "stone", "nonpareil", "bouquet"].map((p) => m.marbleRecipe(7, p).ops.length) }
  })
  expect(r.same).toBe(true)
  expect(r.kinds.every((n) => n > 20)).toBe(true)
  expect(errors).toEqual([])
})

test("the reader plays the included ambience scene with no folder picked", async ({ page }) => {
  await openApp(page)
  await openFixtureLibrary(page)
  await page.click("#pvRead")
  await page.waitForFunction(() => window.mc.reader.state.laidOut)
  await expect.poll(() => page.evaluate(() => document.getElementById("ambVideo").getAttribute("src") || "")).toContain("ambience/cozy-cottage.webm")
  await page.keyboard.press("a")
  await expect(page.locator("#ambSelect")).toHaveValue("builtin:cozy-cottage")
  await page.selectOption("#ambSelect", "builtin:brown-noise")
  await expect.poll(() => page.evaluate(() => document.getElementById("ambVideo").getAttribute("src") || "")).toContain("ambience/brown-noise.webm")

  // The brown noise and the gradient show their true colours; each scene keeps its own dimming.
  const dim = () => page.evaluate(() => getComputedStyle(document.getElementById("reader")).getPropertyValue("--dim"))
  expect(await dim()).toBe("0")
  await page.locator("#ambDimRange").fill("0.5")
  await page.selectOption("#ambSelect", "builtin:gradient")
  await expect(page.locator("#ambGradient")).toBeVisible()
  expect(await dim()).toBe("0")
  expect(await page.evaluate(() => document.getElementById("ambVideo").getAttribute("src"))).toBe(null)
  await page.selectOption("#ambSelect", "builtin:cozy-cottage")
  await expect(page.locator("#ambGradient")).toBeHidden()
  expect(await dim()).toBe("0.35")
  await page.selectOption("#ambSelect", "builtin:brown-noise")
  expect(await dim()).toBe("0.5")

  // The gradient is remembered like any other scene.
  await page.selectOption("#ambSelect", "builtin:gradient")
  await page.click("#rBack")
  await expect(page.locator("#reader")).toBeHidden()
  await page.click("#pvRead")
  await expect(page.locator("#ambGradient")).toBeVisible()
  await page.evaluate(() => window.mc.ambience.togglePanel(true))
  await page.selectOption("#ambSelect", "none")
  await expect(page.locator("#ambGradient")).toBeHidden()
  await expect.poll(() => page.evaluate(() => document.getElementById("ambVideo").getAttribute("src"))).toBe(null)
})

test("pages turn by dragging, and fall back when let go early", async ({ page }) => {
  const errors = await openApp(page)
  await openFixtureLibrary(page)
  await page.locator(".sb", { hasText: "Salt and Starlight" }).hover()
  await page.click("#pvRead")
  await page.waitForFunction(() => window.mc.reader.state.laidOut && !window.mc.reader.state.flip, null, { timeout: 20_000 })
  await page.keyboard.press("ArrowRight") // off the shut cover first (the shut book sits off centre)
  await page.waitForFunction(() => !window.mc.reader.state.flip)
  const box = await page.locator("#book").boundingBox()
  const y = box.y + box.height / 2
  const dragTo = async (from, to, { hold = false } = {}) => {
    await page.mouse.move(box.x + box.width * from, y)
    await page.mouse.down()
    for (let i = 1; i <= 8; i++) await page.mouse.move(box.x + box.width * (from + ((to - from) * i) / 8), y)
    // Holding still before letting go kills the flick speed, so only the distance counts.
    if (hold) for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(40)
      await page.mouse.move(box.x + box.width * to, y + (i % 2))
    }
    await page.mouse.up()
    await page.waitForFunction(() => !window.mc.reader.state.flip)
  }
  const start = await page.evaluate(() => window.mc.reader.state.page)
  await dragTo(0.92, 0.82, { hold: true }) // a small, slow pull: the page falls back
  expect(await page.evaluate(() => window.mc.reader.state.page)).toBe(start)
  await dragTo(0.92, 0.2) // pulled across the spine: it turns
  expect(await page.evaluate(() => window.mc.reader.state.page)).toBe(start + 2)
  await dragTo(0.1, 0.8) // the left page dragged right: back again
  expect(await page.evaluate(() => window.mc.reader.state.page)).toBe(start)
  // Pulled out, brought all the way back and let go: no turn, and the leaf is not left turning.
  await page.mouse.move(box.x + box.width * 0.92, y)
  await page.mouse.down()
  for (const f of [0.85, 0.7, 0.6, 0.75, 0.9, 0.97]) await page.mouse.move(box.x + box.width * f, y)
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(40)
    await page.mouse.move(box.x + box.width * 0.97, y + (i % 2))
  }
  await page.mouse.up()
  await page.waitForFunction(() => !window.mc.reader.state.flip)
  expect(await page.evaluate(() => window.mc.reader.state.page)).toBe(start)
  // The left page dragged left does nothing (it turns from its own side only).
  await dragTo(0.3, 0.05)
  expect(await page.evaluate(() => window.mc.reader.state.page)).toBe(start)
  // The progress line is read-only and reports the percentage.
  await expect(page.locator("#rProg")).toHaveAttribute("aria-valuenow", /\d+/)
  await expect(page.locator("#rfoot input[type=range]")).toHaveCount(0)
  expect(errors).toEqual([])
})

test("book sounds toggle with S and the speaker button", async ({ page }) => {
  await openApp(page)
  await expect(page.locator("#sfxBtn")).toHaveAttribute("aria-pressed", "true")
  await page.keyboard.press("s")
  await expect(page.locator("#sfxBtn")).toHaveAttribute("aria-pressed", "false")
  expect(await page.evaluate(() => window.mc.settings.sfx)).toBe(false)
  await page.click("#sfxBtn")
  await expect(page.locator("#sfxBtn")).toHaveAttribute("aria-pressed", "true")
})
