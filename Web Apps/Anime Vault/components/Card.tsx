"use client"

import { scoreOf, shapeOf, titleOf, type Anime } from "@/lib/anilist"
import { setStatus, STATUSES, useVault } from "@/lib/vault"
import { Icon, Star } from "./Icons"
import { showToast } from "./Toast"

/** Reads "8.4 out of 10" to a screen reader */
export function Score({ anime }: { anime: Anime }) {
  const score = scoreOf(anime)
  if (!score) return null
  return (
    <span className="score">
      <Star />
      {score}
      <span className="visually-hidden"> out of 10</span>
    </span>
  )
}

export function Card({ anime, onOpen }: { anime: Anime; onOpen: (id: number) => void }) {
  const saved = useVault()[anime.id]
  const title = titleOf(anime)

  const toggle = () => {
    const old = setStatus(anime, saved ? null : "want")
    showToast(saved ? `Removed ${title}` : `Saved ${title} to your vault`, old)
  }

  return (
    <article className="card">
      <button type="button" className="card__open" onClick={() => onOpen(anime.id)}>
        <span className="card__cover" style={{ backgroundColor: anime.coverImage.color ?? undefined }}>
          <img src={anime.coverImage.extraLarge} alt="" width={230} height={325} loading="lazy" decoding="async" />
        </span>
        <span className="card__title">{title}</span>
        <span className="card__meta">
          <span>{shapeOf(anime)}</span>
          <Score anime={anime} />
        </span>
      </button>
      <button type="button" className="card__save" aria-pressed={!!saved} aria-label={`Save ${title}`} title={saved ? `${STATUSES[saved.status]}. Click to remove` : "Save to your vault"} onClick={toggle}>
        <Icon name="bookmark" filled={!!saved} />
      </button>
    </article>
  )
}

export function CardSkeletons({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div className="card card--empty" key={i} aria-hidden="true">
          <span className="card__cover" />
          <span className="card__line" />
          <span className="card__line card__line--short" />
        </div>
      ))}
    </>
  )
}
