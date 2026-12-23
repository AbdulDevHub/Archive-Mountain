"use client"

/** The visitor's own list, kept in this browser's storage */
import { useSyncExternalStore } from "react"
import type { Anime } from "./anilist"

export const STATUSES = { want: "Want To Watch", watching: "Watching", watched: "Watched" } as const
export type Status = keyof typeof STATUSES

export interface Entry {
  anime: Anime
  status: Status
  savedAt: number
}
type Vault = Record<string, Entry>

const KEY = "anime-vault:list"
const EMPTY: Vault = {}
let vault: Vault | null = null
const listeners = new Set<() => void>()

function read(): Vault {
  if (vault) return vault
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}")
    vault = saved && typeof saved === "object" ? (Object.fromEntries(Object.entries(saved as Vault).filter(([, e]) => e?.anime?.id && e.status in STATUSES)) as Vault) : {}
  } catch {
    vault = {} // storage blocked or damaged
  }
  return vault
}

function write(next: Vault) {
  vault = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Not remembered, but it still works for this visit
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  // Another tab changed the list
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return
    vault = null
    listener()
  }
  listeners.add(listener)
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

export const useVault = () => useSyncExternalStore(subscribe, read, () => EMPTY)

/** Save under a status, or take it out with null. Returns the old entry, so it can be put back. */
export function setStatus(anime: Anime, status: Status | null): Entry | undefined {
  const { [anime.id]: old, ...rest } = read()
  write(status ? { ...rest, [anime.id]: { anime: slim(anime), status, savedAt: old?.savedAt ?? Date.now() } } : rest)
  return old
}

export const putBack = (entry: Entry) => write({ ...read(), [entry.anime.id]: entry })

/** Only what a card needs, not the whole detail page */
function slim({ id, title, coverImage, format, episodes, averageScore, seasonYear, isAdult, genres }: Anime): Anime {
  return { id, title, coverImage, format, episodes, averageScore, seasonYear, isAdult, genres, nextAiringEpisode: null }
}
