/** Small extras for the pre-rendered Inside The Mountain page: the paper reader and the menu highlight */
import { pageUrl } from "../data/insideUrls.ts"
import { byId } from "../ui/dom.ts"
import { startMineCart } from "./mineCart.ts"

startMineCart()

const reader = byId<HTMLDialogElement>("reader")
const pages = byId("reader-pages")
const audio = byId<HTMLAudioElement>("reader-audio")

function openPaper(link: HTMLAnchorElement) {
  const { paper = "", pages: total = "0" } = link.dataset
  const cover = link.querySelector<HTMLImageElement>("img:last-of-type")
  const ratio = cover?.naturalWidth ? `${cover.naturalWidth} / ${cover.naturalHeight}` : "17 / 22"
  const noun = link.classList.contains("paper--wide") ? "Slide" : "Page"

  byId("reader-title").textContent = link.querySelector(".paper__name")?.textContent ?? ""
  byId<HTMLAnchorElement>("reader-file").href = link.href
  pages.replaceChildren(
    ...Array.from({ length: Number(total) }, (_, i) => {
      const img = document.createElement("img")
      img.loading = "lazy"
      img.style.aspectRatio = ratio
      img.alt = `${noun} ${i + 1} of ${total}`
      img.src = pageUrl(paper, i + 1)
      return img
    }),
  )
  audio.hidden = !link.dataset.audio
  if (link.dataset.audio) audio.src = link.dataset.audio
  reader.showModal()
  pages.scrollTop = 0
  pages.focus()
  countPages()
}

/** "Page 3 of 15": the page crossing the middle of the reader, or the last one once scrolled to the end */
function countPages() {
  const middle = pages.getBoundingClientRect().top + pages.clientHeight / 2
  const atEnd = pages.scrollTop > 0 && pages.scrollTop + pages.clientHeight >= pages.scrollHeight - 2
  const current = atEnd ? pages.lastElementChild : [...pages.children].filter((page) => page.getBoundingClientRect().top <= middle).at(-1) ?? pages.firstElementChild
  byId("reader-count").textContent = current?.getAttribute("alt") ?? ""
}

document.addEventListener("click", (e) => {
  const link = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-paper]")
  // Ctrl, Shift and middle clicks still open the file on GitHub in a new tab
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return
  e.preventDefault()
  openPaper(link)
})
pages.addEventListener("scroll", countPages, { passive: true })
byId("reader-close").addEventListener("click", () => reader.close())
reader.addEventListener("close", () => audio.pause())
reader.addEventListener("click", (e) => {
  if (e.target === reader) reader.close() // the dimmed backdrop
})
for (const link of document.querySelectorAll("a[data-paper]")) link.setAttribute("aria-haspopup", "dialog")

// The visitor's mouse carries a lantern along the rock
const lamp = byId("lamp")
addEventListener(
  "pointermove",
  (e) => {
    if (e.pointerType !== "mouse") return
    lamp.style.setProperty("--lamp-x", `${e.clientX}px`)
    lamp.style.setProperty("--lamp-y", `${e.clientY}px`)
  },
  { passive: true },
)

// Mark the layer being read in the menu, and keep its link in view on narrow screens
const menu = byId("menu")
const visible = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      const link = menu.querySelector<HTMLElement>(`a[href="#${target.id}"]`)
      if (!link) continue
      if (isIntersecting) {
        link.setAttribute("aria-current", "true")
        menu.scrollTo({ left: link.offsetLeft - (menu.clientWidth - link.offsetWidth) / 2 })
      } else link.removeAttribute("aria-current")
    }
  },
  { rootMargin: "-45% 0px -54%" }, // a thin line just above the middle of the screen
)
for (const layer of document.querySelectorAll(".layer")) visible.observe(layer)
