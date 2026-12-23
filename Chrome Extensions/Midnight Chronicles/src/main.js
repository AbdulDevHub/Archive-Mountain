// Entry point: wires the library, the reader, ambience, drag-and-drop and keyboard shortcuts.

import * as library from "./library.js"
import * as views from "./libraryView.js"
import * as reader from "./reader.js"
import * as ambience from "./ambience.js"
import * as sfx from "./sfx.js"
import * as listen from "./listen.js"
import * as tts from "./tts.js"
import { watchArt } from "./covers.js"
import { settings, save } from "./settings.js"
import { $, icon, toast, initRipple } from "./ui.js"

function applySfx() {
  $("sfxBtn").innerHTML = icon(settings.sfx ? "volume" : "mute")
  $("sfxBtn").setAttribute("aria-pressed", String(settings.sfx))
  $("sfxBtn").title = settings.sfx ? "Book Sounds On (S)" : "Book Sounds Off (S)"
  $("ambSfx").checked = settings.sfx
}

function toggleSounds() {
  sfx.toggleSfx()
  applySfx()
  toast(settings.sfx ? "Book sounds on" : "Book sounds off")
}

async function openStory(story) {
  if (!story) return
  await reader.openReader(story)
  views.syncHomeVideo()
}

async function openFolder() {
  let ok = false
  try {
    ok = await library.pickFolder()
  } catch (error) {
    console.warn(error)
    toast("Couldn't read that folder.")
    return
  }
  if (!ok) return
  toast(`Opened “${library.lib.name}”: ${library.lib.stories.length} ${library.lib.stories.length === 1 ? "story" : "stories"}`)
}

async function openDemo() {
  try {
    await library.openDemo()
  } catch (error) {
    console.warn(error)
    toast("Couldn't load the demo library.")
  }
}

async function openSingleFile() {
  const story = await library.pickFile()
  if (story) openStory(story)
}

function wireLibrary() {
  $("emptyFolderBtn").addEventListener("click", openFolder)
  $("emptyFileBtn").addEventListener("click", openSingleFile)
  $("demoBtn").addEventListener("click", openDemo)
  // Firefox, Safari and most phones can't open folders: Home offers only the demo there.
  $("empty").classList.toggle("demo-only", !window.showDirectoryPicker)
  $("demoBtn").classList.toggle("pill-gold", !window.showDirectoryPicker)
  $("homeBtn").addEventListener("click", () => views.showHome(true))
  $("backToLibBtn").addEventListener("click", () => views.showHome(false))
  $("sfxBtn").addEventListener("click", toggleSounds)
  $("search").addEventListener("input", () => views.renderLibrary())
  $("sortSelect").addEventListener("change", (e) => {
    // Last Read and Word Count read best newest/longest first by default.
    save({ sort: e.target.value, sortDir: e.target.value === "name" ? "asc" : e.target.value === "words" ? "desc" : "asc" })
    views.renderLibrary()
  })
  $("sortDir").addEventListener("click", () => {
    save({ sortDir: settings.sortDir === "desc" ? "asc" : "desc" })
    views.renderLibrary()
  })
  $("viewGrid").addEventListener("click", () => setView("grid"))
  $("viewShelf").addEventListener("click", () => setView("shelf"))
  // A sideways wheel (tilt wheel, sideways swipe) scrolls the library up and down, as in Lumen.
  $("libMain").addEventListener(
    "wheel",
    (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      $("libMain").scrollBy(0, e.deltaX)
    },
    { passive: false },
  )
  new ResizeObserver(() => views.onResize()).observe($("libMain"))
  library.onLibraryChange(() => {
    // Leaving Home already renders the library.
    if (!(library.lib.stories.length && views.showHome(false))) views.renderLibrary()
  })
  views.setOpener((story) => openStory(story))
}

function setView(v) {
  if (settings.view === v) return
  save({ view: v })
  views.renderLibrary()
}

function wireReader() {
  $("rBack").addEventListener("click", reader.closeReader)
  $("rToc").addEventListener("click", () => reader.toggleToc())
  $("tocClose").addEventListener("click", () => reader.toggleToc(false))
  $("rFontDown").addEventListener("click", () => reader.changeFont(-1))
  $("rFontUp").addEventListener("click", () => reader.changeFont(1))
  $("rPageTheme").addEventListener("click", reader.togglePageTheme)
  $("rFull").addEventListener("click", reader.toggleFullscreen)
  $("turnPrev").addEventListener("click", () => reader.turn(-1))
  $("turnNext").addEventListener("click", () => reader.turn(1))
  $("book").addEventListener("click", reader.onBookClick)
  $("book").addEventListener("pointerdown", reader.onDragStart)
  $("book").addEventListener("pointermove", reader.onDragMove)
  $("book").addEventListener("pointerup", reader.onDragEnd)
  $("book").addEventListener("pointercancel", reader.onDragCancel)
  $("book").addEventListener("lostpointercapture", reader.onDragCancel)
  $("ambSfx").addEventListener("change", toggleSounds)
  $("stage").addEventListener("wheel", reader.onWheel, { passive: false })
  $("reader").addEventListener("pointermove", reader.wakeBars)
  $("reader").addEventListener("focusin", reader.wakeBars)
  $("stage").addEventListener("click", (e) => {
    if (e.target === $("stage")) {
      reader.toggleToc(false)
      ambience.togglePanel(false)
      listen.toggleVoicePanel(false)
    }
  })
  new ResizeObserver(() => reader.onResize()).observe($("stage"))
  reader.setOnClose(async () => {
    await library.refreshProgress()
    views.renderLibrary() // also restarts the home scene
  })
}

function wireKeys() {
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const typing = e.target.closest?.("input, select, textarea")
    if ((e.key === "s" || e.key === "S") && !typing && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
      toggleSounds()
      return
    }
    if (reader.isOpen()) return reader.readerKey(e)
    if (e.key === "/" && !typing) {
      e.preventDefault()
      $("search").focus()
      return
    }
    if (typing) {
      if (e.key === "Escape") e.target.blur()
      return
    }
    if ((e.key === "v" || e.key === "V") && !views.isHome()) {
      setView(settings.view === "grid" ? "shelf" : "grid")
      return
    }
    // Bookcase keys only when focus is on the bookcase (or nothing), never on a toolbar button.
    const onShelf = e.target === document.body || e.target.closest?.("#bookcase, #preview .pv-stage")
    if (onShelf && views.libraryKey(e)) e.preventDefault()
  })
}

function wireDrop() {
  let depth = 0
  const show = (on) => ($("drop").hidden = !on)
  addEventListener("dragenter", (e) => {
    if (!e.dataTransfer?.types.includes("Files") || reader.isOpen()) return
    depth++
    show(true)
  })
  addEventListener("dragleave", () => {
    depth = Math.max(0, depth - 1)
    if (!depth) show(false)
  })
  addEventListener("dragover", (e) => e.preventDefault())
  addEventListener("drop", async (e) => {
    e.preventDefault()
    depth = 0
    show(false)
    if (reader.isOpen()) return toast("Close the book first to open another.")
    const items = [...(e.dataTransfer?.items || [])].filter((i) => i.kind === "file")
    const handles = await Promise.all(items.map((i) => i.getAsFileSystemHandle?.() ?? null))
    const dir = handles.find((h) => h?.kind === "directory")
    if (dir) {
      if (await library.openDirectory(dir)) toast(`Opened “${dir.name}”`)
      return
    }
    const fileHandle = handles.find((h) => h?.kind === "file" && library.STORY_EXT.test(h.name))
    const file = fileHandle || [...(e.dataTransfer?.files || [])].find((f) => library.STORY_EXT.test(f.name))
    if (file) openStory(await library.storyFromFile(file))
    else toast("Drop a folder of stories, or a .md or .txt file.")
  })
}

async function restore() {
  let result = { state: "none" }
  try {
    result = await library.restoreLastFolder()
  } catch (error) {
    // The remembered folder was moved or deleted: forget it.
    console.warn(error)
    await library.forgetLastFolder()
  }
  if (result.state === "needs-permission") {
    const btn = $("reconnectBtn")
    btn.hidden = false
    btn.innerHTML = `${icon("folder")}<span></span>`
    btn.querySelector("span").textContent = `Reopen “${result.name}”`
    btn.onclick = async () => {
      if (await library.openDirectory(result.handle)) btn.hidden = true
    }
  }
  views.renderLibrary()
}

initRipple()
applySfx()
views.renderHomeBooks()
watchArt()
sfx.initSfx()
wireLibrary()
wireReader()
wireKeys()
wireDrop()
ambience.initAmbience()
listen.initListening()
restore().finally(() => document.body.classList.add("ready"))

// For tests and debugging.
window.mc = { library, views, reader, ambience, settings, sfx, listen, tts }
