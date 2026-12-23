"use client"

import { useEffect, useRef, useState } from "react"
import { fetchPage, FORMATS, GENRES, SORTS, type Anime, type Filters } from "@/lib/anilist"
import { Card, CardSkeletons } from "./Card"
import { Icon } from "./Icons"

const NO_FILTERS: Filters = { search: "", genre: "", year: "", format: "", sort: "POPULARITY_DESC" }
const THIS_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: THIS_YEAR - 1979 }, (_, i) => String(THIS_YEAR - i))
/** Pages that load by themselves; after that a button does it, so the end of the page can be reached */
const AUTO_PAGES = 3

export function Browse({ onOpen }: { onOpen: (id: number) => void }) {
  const [filters, setFilters] = useState(NO_FILTERS)
  const [typed, setTyped] = useState("")
  const [list, setList] = useState<Anime[]>([])
  const [page, setPage] = useState(1)
  const [more, setMore] = useState(false)
  const [state, setState] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState("")
  const [attempt, setAttempt] = useState(0)
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  const change = (next: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...next }))
    setPage(1)
  }

  // Search once the typing pauses
  useEffect(() => {
    if (typed.trim() === filters.search) return
    const timer = setTimeout(() => change({ search: typed.trim() }), 450)
    return () => clearTimeout(timer)
  }, [typed, filters.search])

  useEffect(() => {
    let current = true
    setState("loading")
    if (page === 1) setList([])
    fetchPage(filters, page).then(
      (result) => {
        if (!current) return
        // A title can slip onto the next page while the ranking changes
        setList((old) => (page === 1 ? result.anime : [...old, ...result.anime.filter((a) => !old.some((o) => o.id === a.id))]))
        setMore(result.more)
        setState("ready")
      },
      (e: Error) => {
        if (!current) return
        setError(e.message)
        setState("error")
      },
    )
    return () => {
      current = false
    }
  }, [filters, page, attempt])

  const canLoad = state === "ready" && more
  useEffect(() => {
    if (!canLoad || page >= AUTO_PAGES || !end.current) return
    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && setPage((p) => p + 1), { rootMargin: "500px" })
    watcher.observe(end.current)
    return () => watcher.disconnect()
  }, [canLoad, page])

  // "/" jumps to the search box
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (e.key !== "/" || e.ctrlKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(target.tagName) || document.querySelector("dialog[open]")) return
      e.preventDefault()
      input.current?.focus()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  const filtered = filters.search || filters.genre || filters.year || filters.format || filters.sort !== NO_FILTERS.sort
  const clear = () => {
    setTyped("")
    change(NO_FILTERS)
  }

  const select = (key: "format" | "year" | "sort", label: string, options: [string, string][], any?: string) => (
    <label className="field">
      <span className="field__label">{label}</span>
      <select value={filters[key]} onChange={(e) => change({ [key]: e.target.value })}>
        {any && <option value="">{any}</option>}
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <section className="section" id="browse" aria-labelledby="browse-title">
      <h2 id="browse-title">Browse Everything</h2>
      <div className="filters">
        <label className="field field--search">
          <span className="field__label">Search</span>
          <span className="field__box">
            <Icon name="search" />
            <input ref={input} type="search" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Frieren, One Piece…" autoComplete="off" spellCheck={false} />
          </span>
        </label>
        {select("format", "Type", Object.entries(FORMATS), "Any Type")}
        {select("year", "Year", YEARS.map((y) => [y, y]), "Any Year")}
        {select("sort", "Order", Object.entries(SORTS))}
      </div>
      <div className="choices choices--genres" role="group" aria-label="Genre">
        <button type="button" className="chip" aria-pressed={!filters.genre} onClick={() => change({ genre: "" })}>
          All Genres
        </button>
        {GENRES.map((genre) => (
          <button type="button" className="chip" key={genre} aria-pressed={filters.genre === genre} onClick={() => change({ genre: filters.genre === genre ? "" : genre })}>
            {genre === "Slice of Life" ? "Slice Of Life" : genre}
          </button>
        ))}
      </div>

      <div className="grid" aria-busy={state === "loading"}>
        {list.map((anime) => (
          <Card key={anime.id} anime={anime} onOpen={onOpen} />
        ))}
        {state === "loading" && <CardSkeletons count={12} />}
      </div>

      <div ref={end} />
      {state === "ready" && !list.length && (
        <div className="notice">
          <p>Nothing matches those choices.</p>
          <button type="button" className="button" onClick={clear}>
            Clear The Filters
          </button>
        </div>
      )}
      {state === "error" && (
        <div className="notice" role="alert">
          <p>{error}</p>
          <button type="button" className="button" onClick={() => setAttempt((a) => a + 1)}>
            Try Again
          </button>
        </div>
      )}
      {canLoad && page >= AUTO_PAGES && (
        <div className="notice">
          <button type="button" className="button" onClick={() => setPage((p) => p + 1)}>
            Show More
          </button>
        </div>
      )}
      <p className="visually-hidden" role="status">
        {state === "ready" && filtered ? `${list.length}${more ? " or more" : ""} titles found` : ""}
      </p>
    </section>
  )
}
