import { test, expect } from "@playwright/test"
import { openApp, openFixtureLibrary, makeOpfsFolder } from "./helpers.mjs"

// The voice is a stand-in (tests/fake-voice-worker.js) that beeps once per word, so nothing is downloaded.
async function openBook(page, title, { delay = 20, query = "", downloaded = true, speed = 1 } = {}) {
  const errors = await openApp(page)
  await page.evaluate(
    ({ delay, query, downloaded, speed }) => {
      window.mc.tts.config.worker = `/tests/fake-voice-worker.js?delay=${delay}${query}`
      window.mc.tts.config.fake = { downloaded }
      Object.assign(window.mc.settings, { engine: "wasm", listenTip: true, speed })
    },
    { delay, query, downloaded, speed },
  )
  await openFixtureLibrary(page)
  await page.evaluate((t) => window.mc.reader.openReader(window.mc.library.lib.stories.find((s) => s.title === t)), title)
  await page.waitForFunction(() => window.mc.reader.state.laidOut && !window.mc.reader.state.flip)
  return errors
}
const state = (page) =>
  page.evaluate(() => {
    const { listenState: N } = window.mc.listen
    const marked = [...(CSS.highlights.get("voice") || [])].map((r) => r.toString().replace(/\s+/g, " "))
    return { on: N.on, playing: N.playing, at: N.at, text: N.list[N.at]?.text, page: N.page, along: N.along, facing: window.mc.reader.facing(), marked }
  })
const reading = (page, at) => page.waitForFunction((n) => window.mc.listen.listenState.clips.has(window.mc.listen.listenState.at) && window.mc.listen.listenState.at >= n, at)

test("stories are split into sentences that can be found on the page again", async ({ page }) => {
  await openApp(page)
  const r = await page.evaluate(async () => {
    const { parseStory } = await import("/src/story.js")
    const { passagesOf, sentences, rangeIn } = await import("/src/speech.js")
    const cut = (t) => sentences(t).map(([a, b]) => t.slice(a, b))
    const long = "The road went on, past the mill and the river, " .repeat(12) + "and then it stopped."
    const { blocks } = parseStory(`## Chapter 1 - The Door\n\nMr. Hill *opened* the door slowly and looked out at the rain. "Stop!" he said. No. It was the 3.14 of the month, or so **they** claimed at the time.\n\n* * *\n\nLine one  \nLine two.\n\n${long}`, "x.md")
    const list = passagesOf(blocks)
    const back = list.map((p) => {
      const t = document.createElement("template")
      t.innerHTML = blocks[p.block].html
      return rangeIn(t.content.firstElementChild, p.start, p.end).toString().replace(/\s+/g, " ").trim() === p.text
    })
    return { cut: cut('Mr. Hill came. "Stop!" he said. It cost 3.14 dollars… and more. Then J. R. Smith left!'), texts: list.map((p) => p.text), pauses: list.map((p) => p.pause), back: back.every(Boolean), longest: Math.max(...list.map((p) => p.text.length)), joined: list.slice(-4).map((p) => p.text).join(" ").length }
  })
  expect(r.cut).toEqual(["Mr. Hill came.", '"Stop!" he said.', "It cost 3.14 dollars… and more.", "Then J. R. Smith left!"])
  expect(r.texts.slice(0, 6)).toEqual([
    "Chapter 1",
    "The Door",
    'Mr. Hill opened the door slowly and looked out at the rain. "Stop!" he said. No.',
    "It was the 3.14 of the month, or so they claimed at the time.",
    "Line one",
    "Line two.",
  ])
  expect(r.pauses[1]).toBe(0.9) // after a chapter heading
  expect(r.pauses[3]).toBeGreaterThan(1) // a scene break follows
  expect(r.back).toBe(true)
  expect(r.longest).toBeLessThanOrEqual(280)
})

test("listening offers the download first, then reads, highlights and saves the audio", async ({ page }) => {
  const errors = await openBook(page, "The Lantern Keeper", { downloaded: false })
  await page.keyboard.press("l")
  await expect(page.locator("#voicePanel")).toBeVisible()
  await expect(page.locator("#voiceStart")).toHaveText("Download And Listen (92 MB)")
  expect((await state(page)).on).toBe(false)
  await page.click("#voiceStart")
  await expect(page.locator("#voicePanel")).toBeHidden()
  await expect(page.locator("#lBar")).toBeVisible()
  // The shut book opens by itself and turns to the first page of text.
  await page.waitForFunction(() => window.mc.reader.state.page === 4 && !window.mc.reader.state.flip)
  await reading(page, 1)
  const s = await state(page)
  expect(s.playing).toBe(true)
  expect(s.marked).toContain(s.text)
  await expect.poll(async () => (await state(page)).at).toBeGreaterThan(s.at)
  await page.keyboard.press("l")
  expect((await state(page)).playing).toBe(false)
  const at = (await state(page)).at
  await page.waitForTimeout(700)
  expect((await state(page)).at).toBe(at)
  await page.click("#lNext")
  await expect.poll(async () => (await state(page)).at).toBe(at + 1)

  // Again, with a voice that can't make anything new: what was heard is saved, so it plays.
  await page.click("#lStop")
  expect((await state(page)).marked).toEqual([])
  await page.evaluate(() => {
    window.mc.tts.sleep()
    window.mc.tts.config.worker = "/tests/fake-voice-worker.js?initfail=1"
    window.mc.tts.config.fake.downloaded = true
  })
  await page.keyboard.press("l")
  await reading(page, 0)
  await page.click("#lVoice")
  await expect(page.locator("#voiceSaved")).toContainText("MB")
  expect(errors).toEqual([])
})

test("the book follows the voice, lets go when you turn away, and comes back", async ({ page }) => {
  await openBook(page, "Salt and Starlight", { speed: 2 })
  await page.evaluate(() => window.mc.reader.goToPage(8))
  await page.keyboard.press("l")
  await reading(page, 0)
  let s = await state(page)
  expect(s.page).toBe(8) // starts on the page you are looking at
  // Skip along until the voice leaves the spread: the book turns with it.
  await page.evaluate(async () => {
    const { listenState: N, step } = window.mc.listen
    while (N.page === 8) {
      step(1)
      await new Promise((r) => setTimeout(r, 20))
    }
  })
  await page.waitForFunction(() => window.mc.reader.state.page === 10 && !window.mc.reader.state.flip)
  s = await state(page)
  expect(s.along).toBe(true)
  expect(s.marked.length).toBeGreaterThan(0)

  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("ArrowRight")
  await page.waitForFunction(() => !window.mc.reader.state.flip)
  s = await state(page)
  expect(s).toMatchObject({ along: false, facing: 14 })
  await expect.poll(async () => (await state(page)).at).toBeGreaterThan(s.at)
  expect((await state(page)).facing).toBe(14) // reading went on, the page stayed
  await page.click("#lFind")
  await expect.poll(async () => { const x = await state(page); return x.along && x.facing === x.page }).toBe(true)

  // Bigger text moves everything: the book stays with the voice.
  await page.keyboard.press("=")
  await page.waitForFunction(() => getComputedStyle(document.getElementById("reader")).getPropertyValue("--fs") === "19px")
  await page.waitForTimeout(300)
  s = await state(page)
  expect(s.facing).toBe(s.page)
  expect(s.marked.length).toBeGreaterThan(0)
  await page.keyboard.press("-")

  // Clicking a sentence reads from there instead of turning the page.
  await page.waitForTimeout(300)
  const target = await page.evaluate(() => {
    const { listenState: N } = window.mc.listen
    const el = [...document.querySelectorAll("#book > .pg-r [data-b]")].at(1)
    const i = N.list.findIndex((p) => p.block === Number(el.dataset.b))
    const r = el.getBoundingClientRect()
    return { i, x: r.left + r.width / 2, y: r.top + 12, page: window.mc.reader.facing() }
  })
  await page.mouse.click(target.x, target.y)
  s = await state(page)
  expect(s.at).toBeGreaterThanOrEqual(target.i)
  expect(s.at).toBeLessThan(target.i + 3)
  expect(s.facing).toBe(target.page)

  // Closing the book ends it; opening it again starts where the voice was.
  await page.click("#lStop")
  const heard = (await state(page)).text
  await page.keyboard.press("Escape")
  await expect(page.locator("#reader")).toBeHidden()
  await page.evaluate(() => window.mc.reader.openReader(window.mc.library.lib.stories.find((x) => x.title === "Salt and Starlight")))
  await page.waitForFunction(() => window.mc.reader.state.laidOut)
  await page.keyboard.press("l")
  await reading(page, 0)
  const again = await page.evaluate(() => window.mc.listen.listenState.list.map((p) => p.text))
  expect(Math.abs(again.indexOf((await state(page)).text) - again.indexOf(heard))).toBeLessThan(3)
})

test("the ambience softens under the voice, and a voice that can't start says so", async ({ page }) => {
  await openBook(page, "The Lantern Keeper")
  const volume = () => page.evaluate(() => document.getElementById("ambVideo").volume)
  const full = await volume()
  await page.keyboard.press("l")
  await expect.poll(volume).toBeCloseTo(full * 0.4, 2)
  await page.keyboard.press("l")
  await expect.poll(volume).toBeCloseTo(full, 2)
  await page.click("#lStop")
  await page.evaluate(async () => {
    window.mc.tts.sleep()
    window.mc.tts.config.worker = "/tests/fake-voice-worker.js?initfail=1"
    window.mc.settings.voice = "am_adam" // nothing saved in this voice
  })
  await page.keyboard.press("l")
  await expect(page.locator("#toast")).toContainText("Couldn't start the voice")
  expect((await state(page)).on).toBe(false)
  await expect(page.locator("#lBar")).toBeHidden()
})

test("the orb moves with the voice and rests when it stops", async ({ page }) => {
  const errors = await openBook(page, "The Lantern Keeper")
  const orb = page.locator("#voiceOrb")
  const loudness = () => page.evaluate(() => Math.max(...window.mc.listen.orbVoice))
  await expect(orb).toBeHidden()
  await page.keyboard.press("l")
  await expect(orb).toBeVisible()
  await page.waitForFunction(() => Math.max(...window.mc.listen.orbVoice) > 0.4) // looks on every frame
  await page.keyboard.press("l")
  await expect.poll(loudness).toBeLessThan(0.01)
  await expect(orb).toBeVisible()

  // The graphics chip goes away while listening, and comes back: so does the orb, and the voice never stops.
  await page.keyboard.press("l")
  await page.evaluate(() => {
    window.__gone = document.getElementById("voiceOrb").getContext("webgl2").getExtension("WEBGL_lose_context")
    window.__gone.loseContext()
  })
  await page.waitForTimeout(200)
  const at = (await state(page)).at
  await page.evaluate(() => window.mc.listen.step(1))
  await reading(page, at + 1)
  await expect(orb).toBeHidden()
  await page.evaluate(() => window.__gone.restoreContext())
  await expect(orb).toBeVisible()
  await page.waitForFunction(() => Math.max(...window.mc.listen.orbVoice) > 0.4)
  await page.click("#lStop")
  await expect(orb).toBeHidden()

  // Silence measures as nothing, and a hum lands in the low band.
  const m = await page.evaluate(async () => {
    const { measure } = await import("/src/orb.js")
    const hum = Int16Array.from({ length: 24000 }, (_, i) => (i < 12000 ? 0 : 9000 * Math.sin((2 * Math.PI * 120 * i) / 24000)))
    const [low] = measure(hum, 24000)
    return { n: low.length, before: low[10], after: low[40] }
  })
  expect(m.n).toBe(50)
  expect(m.before).toBe(0)
  expect(m.after).toBeGreaterThan(0.9)

  // The best voices come first, with what they are good at.
  expect(await page.locator("#voiceName optgroup").first().locator("option").allTextContents()).toEqual(["❤️ Heart · Best Overall", "🔥 Bella · Lively Storyteller", "🎧 Nicole · Soft Whisper"])
  expect(errors).toEqual([])
})

test("nothing downloads or plays without being asked", async ({ page }) => {
  const errors = await openBook(page, "The Lantern Keeper", { delay: 400 })
  // Listen, then close the book at once: nothing starts in the closed reader.
  await page.keyboard.press("l")
  await page.keyboard.press("Escape")
  await page.waitForTimeout(500)
  expect((await state(page)).on).toBe(false)
  await expect(page.locator("#reader")).toBeHidden()

  // Moving to an engine that isn't here stops and offers the download, even while the voice is waking.
  await page.evaluate(() => window.mc.reader.openReader(window.mc.library.lib.stories.find((s) => s.title === "The Lantern Keeper")))
  await page.waitForFunction(() => window.mc.reader.state.laidOut)
  await page.keyboard.press("l")
  await page.waitForFunction(() => window.mc.listen.listenState.on)
  await page.click("#lVoice")
  await expect(page.locator("#lVoice")).toHaveAttribute("aria-expanded", "true")
  await page.evaluate(() => {
    window.mc.tts.config.fake.downloaded = false
    document.getElementById("voiceEngine").dispatchEvent(new Event("change"))
  })
  await expect(page.locator("#voiceStart")).toHaveText("Download And Listen (92 MB)")
  expect((await state(page)).on).toBe(false)
  await expect(page.locator("#toast")).not.toContainText("Couldn't start")
  await page.keyboard.press("Escape")
  await expect(page.locator("#voicePanel")).toBeHidden()
  await expect(page.locator("#lVoice")).toHaveAttribute("aria-expanded", "false")

  // Saved audio stays within its limit, oldest out first.
  const kept = await page.evaluate(async () => {
    const { putClip, clipBytes, clearClips, getClip } = await import("/src/clips.js")
    await clearClips()
    for (let i = 0; i < 10; i++) {
      await putClip(`k${i}`, new Blob([new Uint8Array(1000)]), 1)
      await new Promise((r) => setTimeout(r, 3))
    }
    return { bytes: await clipBytes(5000), first: !!(await getClip("k0")), last: !!(await getClip("k9")) }
  })
  expect(kept).toEqual({ bytes: 4000, first: false, last: true })
  expect(errors).toEqual([])
})

test("text stories open beside markdown ones, with their header and chapters", async ({ page }) => {
  await openApp(page)
  const r = await page.evaluate(async () => {
    const { parseStory } = await import("/src/story.js")
    const full = parseStory("Title: Batteries Not Included\nDescription: I hate it when\nthe batteries die.\n" + "=".repeat(50) + "\n\nChapter 1: The Drawer\n\nIt was empty.\nI looked again, and it was\nstill empty.\n\n-----\n\nThe chapter of accidents went on.\n", "a.txt")
    const bare = parseStory("Just a story.\n\nWith two parts: this one.", "My Story.txt")
    const broken = parseStory("Title: The Break\n\nIt began here.\n\n=====\n\n1984. It was cold.\n\n- Who is it? he said.", "c.txt")
    const { storyFromFile } = window.mc.library
    const wide = new Uint8Array([0xff, 0xfe, ...new Uint8Array(new Uint16Array([..."Title: Café\n\nHello there."].map((c) => c.charCodeAt(0))).buffer)])
    return {
      full: { title: full.title, description: full.description, chapters: full.chapters, html: full.blocks.slice(1).map((b) => b.html) },
      broken: { title: broken.title, html: broken.blocks.map((b) => b.html).join("") },
      bare: { title: bare.title, blocks: bare.blocks.length },
      wide: (await storyFromFile(new File([wide], "wide.txt"))).title,
    }
  })
  expect(r.full).toMatchObject({ title: "Batteries Not Included", description: "I hate it when the batteries die." })
  expect(r.full.chapters).toEqual([{ label: "Chapter 1", name: "The Drawer", tagline: "", block: 0 }])
  expect(r.full.html).toEqual(['<p class="first">It was empty.</p>', "<p>I looked again, and it was still empty.</p>", expect.stringContaining("scene"), '<p class="noindent">The chapter of accidents went on.</p>', expect.stringContaining("The End")])
  expect(r.bare).toEqual({ title: "My Story", blocks: 3 })
  expect(r.broken.title).toBe("The Break")
  for (const words of ["It began here.", "1984. It was cold.", "- Who is it? he said."]) expect(r.broken.html).toContain(words)
  expect(r.wide).toBe("Café")

  await makeOpfsFolder(page, "Mixed", [["The Lantern Keeper.md", "/tests/fixtures/library/The%20Lantern%20Keeper.md"], ["The Lantern Keeper.txt", "/fonts/OFL-Inter.txt"], ["Old Story.txt", "/fonts/OFL-Inter.txt"], ["README.txt", "/fonts/OFL-Inter.txt"]])
  await page.evaluate(() => window.mc.library.openDirectory(window.__dirs.Mixed))
  expect(await page.evaluate(() => window.mc.library.lib.stories.map((s) => s.fileName).sort())).toEqual(["Old Story.txt", "The Lantern Keeper.md"])
})
