"use client"

/** Popular shows with an episode in the next seven days, one tab per day in the visitor's own time zone */
import { useEffect, useMemo, useState } from "react"
import { titleOf, type Anime } from "@/lib/anilist"

const time = (seconds: number) => new Date(seconds * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })

function dayName(offset: number, date: Date) {
  if (offset === 0) return "Today"
  if (offset === 1) return "Tomorrow"
  return date.toLocaleDateString([], { weekday: "long" })
}

function groupByDay(airing: Anime[], now: Date) {
  return Array.from({ length: 7 }, (_, offset) => {
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
    const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset + 1)
    const shows = airing
      .filter(({ nextAiringEpisode: next }) => next && next.airingAt * 1000 >= Math.max(+from, +now) && next.airingAt * 1000 < +to)
      .sort((a, b) => a.nextAiringEpisode!.airingAt - b.nextAiringEpisode!.airingAt)
    return { name: dayName(offset, from), shows }
  }).filter((day) => day.shows.length)
}

export function Week({ airing, onOpen }: { airing: Anime[]; onOpen: (id: number) => void }) {
  // The build server lives in another time zone, so days are only worked out in the browser
  const [now, setNow] = useState<Date | null>(null)
  const [picked, setPicked] = useState("")
  useEffect(() => setNow(new Date()), [airing])
  const days = useMemo(() => (now ? groupByDay(airing, now) : []), [airing, now])
  const day = days.find((d) => d.name === picked) ?? days[0]
  if (!day) return null

  return (
    <section className="section week" aria-labelledby="week-title">
      <div className="section__head">
        <h2 id="week-title">New Episodes This Week</h2>
        <div className="choices" role="group" aria-label="Day">
          {days.map((d) => (
            <button type="button" className="chip" key={d.name} aria-pressed={d === day} onClick={() => setPicked(d.name)}>
              {d.name}
            </button>
          ))}
        </div>
      </div>
      <ul className="week__list">
        {day.shows.map((anime) => (
          <li key={anime.id}>
            <button type="button" className="week__show" onClick={() => onOpen(anime.id)}>
              <img src={anime.coverImage.large} alt="" width={56} height={78} loading="lazy" style={{ backgroundColor: anime.coverImage.color ?? undefined }} />
              <span className="week__words">
                <span className="week__title">{titleOf(anime)}</span>
                <span className="week__episode">Episode {anime.nextAiringEpisode!.episode}</span>
              </span>
              <time className="week__time" dateTime={new Date(anime.nextAiringEpisode!.airingAt * 1000).toISOString()}>
                {time(anime.nextAiringEpisode!.airingAt)}
              </time>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
