"use client"

/** Everything about one title, over the page. Its address is #anime/<id>, so it can be shared and Back closes it. */
import { useEffect, useRef, useState } from "react"
import { fetchDetail, isShown, plainText, shapeOf, titleOf, type AnimeDetail } from "@/lib/anilist"
import { setStatus, STATUSES, useVault, type Status } from "@/lib/vault"
import { Score } from "./Card"
import { Icon } from "./Icons"

const AIRING: Record<string, string> = { RELEASING: "Airing Now", NOT_YET_RELEASED: "Coming Soon", CANCELLED: "Cancelled", HIATUS: "On A Break" }

export function Detail({ id, onOpen, onClose }: { id: number; onOpen: (id: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [anime, setAnime] = useState<AnimeDetail | null>(null)
  const [error, setError] = useState("")
  const [attempt, setAttempt] = useState(0)
  const saved = useVault()[id]

  useEffect(() => {
    const el = dialog.current!
    const opener = document.activeElement as HTMLElement | null
    if (!el.open) el.showModal()
    return () => {
      el.close()
      opener?.focus?.({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    let current = true
    setAnime(null)
    setError("")
    dialog.current?.scrollTo(0, 0)
    fetchDetail(id).then(
      (a) => current && setAnime(a),
      (e: Error) => current && setError(e.message),
    )
    return () => {
      current = false
    }
  }, [id, attempt])

  const facts: [string, string][] = anime
    ? ([
        ["Year", anime.seasonYear ? String(anime.seasonYear) : ""],
        ["Studio", anime.studios.nodes.map((s) => s.name).join(", ")],
        ["Length", anime.duration ? `${anime.duration} minutes${anime.format === "MOVIE" ? "" : " an episode"}` : ""],
        ["Status", AIRING[anime.status ?? ""] ?? ""],
      ].filter(([, value]) => value) as [string, string][])
    : []
  // The same service can be listed once per region
  const streams = anime?.externalLinks.filter((l, i, all) => l.type === "STREAMING" && /^https:\/\//.test(l.url) && all.findIndex((o) => o.site === l.site) === i).slice(0, 6) ?? []
  const similar = anime?.recommendations.nodes.flatMap(({ mediaRecommendation: m }) => (m && isShown(m) ? [m] : [])).slice(0, 6) ?? []

  return (
    <dialog
      ref={dialog}
      className="detail"
      aria-labelledby={anime ? "detail-title" : undefined}
      aria-label={anime ? undefined : "Anime details"}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === dialog.current && onClose()}
    >
      <div className="detail__body">
        <button type="button" className="round detail__close" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
        {error && (
          <div className="notice notice--tall" role="alert">
            <p>{error}</p>
            <button type="button" className="button" onClick={() => setAttempt((a) => a + 1)}>
              Try Again
            </button>
          </div>
        )}
        {!anime && !error && (
          <div className="detail__loading" role="status">
            <span className="visually-hidden">Loading</span>
          </div>
        )}
        {anime && (
          <>
            <div className="detail__banner" style={{ backgroundColor: anime.coverImage.color ?? undefined }}>
              {anime.bannerImage && <img src={anime.bannerImage} alt="" />}
            </div>
            <div className="detail__main">
              <img className="detail__cover" src={anime.coverImage.extraLarge} alt={`Cover of ${titleOf(anime)}`} width={210} height={297} />
              <div className="detail__head">
                <h2 id="detail-title">{titleOf(anime)}</h2>
                {anime.title.english && anime.title.english !== anime.title.romaji && (
                  <p className="detail__romaji" lang="ja-Latn">
                    {anime.title.romaji}
                  </p>
                )}
                <p className="detail__meta">
                  {shapeOf(anime)} <Score anime={anime} />
                </p>
                <div className="choices" role="group" aria-label="Save to your vault">
                  {(Object.entries(STATUSES) as [Status, string][]).map(([status, label]) => (
                    <button type="button" className="chip chip--save" key={status} aria-pressed={saved?.status === status} onClick={() => setStatus(anime, saved?.status === status ? null : status)}>
                      <Icon name={saved?.status === status ? "check" : "bookmark"} />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="detail__story">
                {anime.description && <p className="detail__text">{plainText(anime.description)}</p>}
                <ul className="tags" aria-label="Genres">
                  {anime.genres.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              </div>
              <div className="detail__side">
                {facts.length > 0 && (
                  <dl className="facts">
                    {facts.map(([name, value]) => (
                      <div key={name}>
                        <dt>{name}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {anime.trailer?.site === "youtube" && (
                  <a className="button button--primary" href={`https://www.youtube.com/watch?v=${encodeURIComponent(anime.trailer.id)}`} target="_blank" rel="noopener noreferrer">
                    <Icon name="play" filled />
                    Watch The Trailer
                  </a>
                )}
              </div>
              {streams.length > 0 && (
                <div className="detail__wide">
                  <h3>Where To Watch</h3>
                  <ul className="streams">
                    {streams.map((l) => (
                      <li key={l.id}>
                        <a className="button" href={l.url} target="_blank" rel="noopener noreferrer">
                          {l.site}
                          <Icon name="link" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {similar.length > 0 && (
                <div className="detail__wide">
                  <h3>If You Like This</h3>
                  <ul className="similar">
                    {similar.map((a) => (
                      <li key={a.id}>
                        <button type="button" onClick={() => onOpen(a.id)}>
                          <img src={a.coverImage.large} alt="" width={120} height={170} loading="lazy" style={{ backgroundColor: a.coverImage.color ?? undefined }} />
                          <span>{titleOf(a)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
