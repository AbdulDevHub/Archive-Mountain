import { readdirSync, statSync } from "node:fs"

/** Opens the app and collects page errors. */
export async function openApp(page) {
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text())
  })
  await page.goto("/")
  await page.waitForFunction(() => document.body.classList.contains("ready"))
  return errors
}

/** Lists a fixture folder as [relativePath, url] pairs (one level of sub-folders). */
export function fixtureFiles(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = `${dir}/${name}`
    if (statSync(full).isDirectory()) for (const sub of readdirSync(full)) out.push([`${name}/${sub}`, `/${full}/${sub}`])
    else out.push([name, `/${full}`])
  }
  return out.map(([rel, url]) => [rel, url.split("/").map(encodeURIComponent).join("/")])
}

/**
 * Copies fixture files into the Origin Private File System and stores the directory handle on
 * window.__dirs[name], so tests can open it like a folder picked with showDirectoryPicker.
 */
export async function makeOpfsFolder(page, name, files) {
  await page.evaluate(
    async ({ name, files }) => {
      const root = await navigator.storage.getDirectory()
      await root.removeEntry(name, { recursive: true }).catch(() => {})
      const dir = await root.getDirectoryHandle(name, { create: true })
      for (const [rel, url] of files) {
        const parts = rel.split("/")
        let d = dir
        for (const p of parts.slice(0, -1)) d = await d.getDirectoryHandle(p, { create: true })
        const blob = await (await fetch(url)).blob()
        const fh = await d.getFileHandle(parts.at(-1), { create: true })
        const w = await fh.createWritable()
        await w.write(blob)
        await w.close()
      }
      window.__dirs ||= {}
      window.__dirs[name] = dir
    },
    { name, files },
  )
}

export async function openFixtureLibrary(page, folder = "tests/fixtures/library", name = "Stories") {
  await makeOpfsFolder(page, name, fixtureFiles(folder))
  await page.evaluate((n) => window.mc.library.openDirectory(window.__dirs[n]), name)
}
