"use client"

import { useState } from "react"
import { STATUSES, useVault, type Status } from "@/lib/vault"
import { Card } from "./Card"

export function MyVault({ onOpen, onBrowse }: { onOpen: (id: number) => void; onBrowse: () => void }) {
  const entries = Object.values(useVault()).sort((a, b) => b.savedAt - a.savedAt)
  const [shown, setShown] = useState<Status | "all">("all")
  const list = shown === "all" ? entries : entries.filter((e) => e.status === shown)
  const tabs: [Status | "all", string][] = [["all", "Everything"], ...(Object.entries(STATUSES) as [Status, string][])]

  return (
    <section className="section section--first" aria-labelledby="vault-title">
      <h1 id="vault-title" className="page-title" tabIndex={-1}>
        My Vault
      </h1>
      {entries.length > 0 && (
        <div className="choices" role="group" aria-label="Show">
          {tabs.map(([key, label]) => (
            <button type="button" className="chip" key={key} aria-pressed={shown === key} onClick={() => setShown(key)}>
              {label}
              <span className="chip__count">{key === "all" ? entries.length : entries.filter((e) => e.status === key).length}</span>
            </button>
          ))}
        </div>
      )}
      {list.length > 0 ? (
        <div className="grid">
          {list.map(({ anime }) => (
            <Card key={anime.id} anime={anime} onOpen={onOpen} />
          ))}
        </div>
      ) : (
        <div className="notice notice--tall">
          <p>{entries.length ? "Nothing on this shelf yet." : "Your vault is empty. Save a title with its bookmark and it waits for you here, in this browser."}</p>
          <button type="button" className="button button--primary" onClick={onBrowse}>
            Browse Anime
          </button>
        </div>
      )}
    </section>
  )
}
