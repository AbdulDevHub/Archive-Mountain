"use client"

/** Holds the page together: which view the address asks for, and the first batch of data */
import { useCallback, useEffect, useState } from "react"
import { fetchStart, type Start } from "@/lib/anilist"
import { useVault } from "@/lib/vault"
import { Browse } from "./Browse"
import { Detail } from "./Detail"
import { MyVault } from "./MyVault"
import { Toast } from "./Toast"
import { Wall } from "./Wall"
import { Week } from "./Week"

const animeIn = (hash: string) => Number(/^#anime\/(\d+)$/.exec(hash)?.[1]) || null

/** `snapshot` was fetched when the site was built: it shows at once, then today's data replaces it */
export default function App({ snapshot }: { snapshot: Start | null }) {
  const [view, setView] = useState<"home" | "vault">("home")
  const [open, setOpen] = useState<number | null>(null)
  const [start, setStart] = useState(snapshot)
  const saved = Object.keys(useVault()).length

  // The address decides what is shown; a title opens over whichever view was there
  useEffect(() => {
    const follow = () => {
      const id = animeIn(location.hash)
      setOpen(id)
      if (!id) setView(location.hash === "#vault" ? "vault" : "home")
    }
    follow()
    window.addEventListener("popstate", follow)
    return () => window.removeEventListener("popstate", follow)
  }, [])

  const go = useCallback((hash: string) => {
    history.pushState(null, "", hash || location.pathname + location.search)
    window.dispatchEvent(new PopStateEvent("popstate"))
  }, [])
  // One history entry however many titles are opened from one another, so Back always closes them
  const openAnime = useCallback((id: number) => {
    if (animeIn(location.hash)) history.replaceState(history.state, "", `#anime/${id}`)
    else history.pushState({ opened: true }, "", `#anime/${id}`)
    window.dispatchEvent(new PopStateEvent("popstate"))
  }, [])
  const closeAnime = () => {
    if (history.state?.opened) return history.back()
    // Came straight to this title from a link: there is nothing of ours to go back to
    history.replaceState(null, "", view === "vault" ? "#vault" : location.pathname + location.search)
    window.dispatchEvent(new PopStateEvent("popstate"))
  }

  useEffect(() => {
    fetchStart().then(setStart, () => {
      // Keep the snapshot; the list further down says what went wrong
    })
  }, [])

  const visit = (next: "home" | "vault") => {
    go(next === "vault" ? "#vault" : "")
    window.scrollTo({ top: 0, behavior: "instant" })
  }
  const browse = () => {
    if (view !== "home") visit("home")
    // Wait for the home view to be back on the page
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById("browse")?.scrollIntoView()))
  }

  return (
    <>
      <header className="bar">
        <button type="button" className="bar__brand" onClick={() => visit("home")}>
          <svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true">
            <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
              <circle cx="32" cy="32" r="19" />
              <path d="M32 6v11M32 47v11M6 32h11M47 32h11" />
            </g>
            <path d="M27.500 25v14a1.500 1.500 0 0 0 2.300 1.300l11-7a1.500 1.500 0 0 0 0-2.600l-11-7a1.500 1.500 0 0 0-2.300 1.300Z" fill="currentColor" />
          </svg>
          Anime Vault
        </button>
        <nav className="bar__nav" aria-label="Pages">
          <button type="button" className="bar__link" onClick={browse}>
            Browse
          </button>
          <button type="button" className="bar__link" aria-current={view === "vault" ? "page" : undefined} onClick={() => visit("vault")}>
            My Vault
            {saved > 0 && <span className="chip__count">{saved}</span>}
          </button>
        </nav>
      </header>
      <main>
        {view === "vault" ? (
          <MyVault onOpen={openAnime} onBrowse={browse} />
        ) : (
          <>
            <Wall anime={start?.trending ?? []} onOpen={openAnime} />
            <Week airing={start?.airing ?? []} onOpen={openAnime} />
            <Browse onOpen={openAnime} />
          </>
        )}
      </main>
      <footer className="foot">
        <p>
          Titles, pictures and scores come from <a href="https://anilist.co">AniList</a>. Your vault stays in this browser.
        </p>
        <button type="button" className="button" onClick={() => window.scrollTo({ top: 0 })}>
          Back To The Top
        </button>
      </footer>
      {open && <Detail id={open} onOpen={openAnime} onClose={closeAnime} />}
      <Toast />
    </>
  )
}
