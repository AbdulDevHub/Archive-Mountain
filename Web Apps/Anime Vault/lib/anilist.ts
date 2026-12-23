/** Everything the app asks AniList (https://docs.anilist.co) for. The API is free, needs no key and allows browser requests. */

const API = "https://graphql.anilist.co"
/** Left out of every list, together with everything AniList marks as adult */
const HIDDEN_GENRES = ["Ecchi", "Hentai"]

export interface Anime {
  id: number
  title: { romaji: string; english: string | null }
  coverImage: { extraLarge: string; large: string; color: string | null }
  format: string | null
  episodes: number | null
  averageScore: number | null
  seasonYear: number | null
  isAdult: boolean
  genres: string[]
  nextAiringEpisode: { episode: number; airingAt: number } | null
}

export interface AnimeDetail extends Anime {
  bannerImage: string | null
  description: string | null
  duration: number | null
  status: string | null
  studios: { nodes: { name: string }[] }
  trailer: { id: string; site: string } | null
  externalLinks: { id: number; site: string; url: string; type: string; language: string | null }[]
  recommendations: { nodes: { mediaRecommendation: Anime | null }[] }
}

export interface Start {
  trending: Anime[]
  airing: Anime[]
}

export interface Filters {
  search: string
  genre: string
  year: string
  format: string
  sort: string
}

export const GENRES = ["Action", "Adventure", "Comedy", "Drama", "Fantasy", "Horror", "Mecha", "Music", "Mystery", "Psychological", "Romance", "Sci-Fi", "Slice of Life", "Sports", "Supernatural", "Thriller"]
export const FORMATS = { TV: "Series", MOVIE: "Film", TV_SHORT: "Short Series", ONA: "Web Series", OVA: "Video Release", SPECIAL: "Special" } as const
export const SORTS = { POPULARITY_DESC: "Most Popular", SCORE_DESC: "Highest Rated", TRENDING_DESC: "Trending Now", START_DATE_DESC: "Newest First" } as const

const CARD = `id title { romaji english } coverImage { extraLarge large color } format episodes averageScore seasonYear isAdult genres nextAiringEpisode { episode airingAt }`

export class ApiError extends Error {}

const cache = new Map<string, Promise<unknown>>()

async function request<T>(query: string, variables: object): Promise<T> {
  let response: Response
  try {
    response = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables }),
    })
  } catch {
    throw new ApiError("AniList can't be reached. Check your connection, then try again.")
  }
  if (response.status === 429) {
    const wait = Number(response.headers.get("Retry-After")) || 60
    throw new ApiError(`AniList allows a limited number of requests a minute. Try again in ${wait} seconds.`)
  }
  const body = await response.json().catch(() => null)
  if (!response.ok || !body?.data) throw new ApiError("AniList didn't answer properly. Try again in a moment.")
  return body.data
}

/** Each question is asked once per visit; failed ones can be asked again */
function ask<T>(query: string, variables: object = {}): Promise<T> {
  const key = query + JSON.stringify(variables)
  let answer = cache.get(key) as Promise<T> | undefined
  if (!answer) {
    answer = request<T>(query, variables)
    cache.set(key, answer)
    answer.catch(() => cache.delete(key))
  }
  return answer
}

export const isShown = (anime: Anime) => !anime.isAdult && !anime.genres.some((g) => HIDDEN_GENRES.includes(g))

export async function fetchStart(): Promise<Start> {
  const data = await ask<{ trending: { media: Anime[] }; airing: { media: Anime[] } }>(
    `query ($hidden: [String]) {
      trending: Page(perPage: 18) { media(type: ANIME, isAdult: false, genre_not_in: $hidden, sort: TRENDING_DESC) { ${CARD} } }
      airing: Page(perPage: 50) { media(type: ANIME, isAdult: false, genre_not_in: $hidden, status: RELEASING, sort: POPULARITY_DESC) { ${CARD} } }
    }`,
    { hidden: HIDDEN_GENRES },
  )
  return { trending: data.trending.media, airing: data.airing.media }
}

export async function fetchPage(filters: Filters, page: number): Promise<{ anime: Anime[]; more: boolean }> {
  // AniList treats a missing variable as "no filter", but not an empty one
  const variables: Record<string, unknown> = { page, hidden: HIDDEN_GENRES }
  const search = filters.search.trim()
  if (search) variables.search = search
  if (filters.genre) variables.genres = [filters.genre]
  if (filters.format) variables.format = filters.format
  if (filters.year) {
    variables.from = Number(filters.year) * 10000
    variables.to = (Number(filters.year) + 1) * 10000
  }
  variables.sort = search && filters.sort === "POPULARITY_DESC" ? ["SEARCH_MATCH"] : [filters.sort]
  // "Newest" should not start with shows announced for years from now
  if (filters.sort === "START_DATE_DESC") variables.statuses = ["RELEASING", "FINISHED"]
  const data = await ask<{ Page: { pageInfo: { hasNextPage: boolean }; media: Anime[] } }>(
    `query ($page: Int, $search: String, $genres: [String], $hidden: [String], $format: MediaFormat, $from: FuzzyDateInt, $to: FuzzyDateInt, $statuses: [MediaStatus], $sort: [MediaSort]) {
      Page(page: $page, perPage: 30) {
        pageInfo { hasNextPage }
        media(type: ANIME, isAdult: false, search: $search, genre_in: $genres, genre_not_in: $hidden, format: $format, startDate_greater: $from, startDate_lesser: $to, status_in: $statuses, sort: $sort) { ${CARD} }
      }
    }`,
    variables,
  )
  return { anime: data.Page.media, more: data.Page.pageInfo.hasNextPage }
}

export async function fetchDetail(id: number): Promise<AnimeDetail> {
  const data = await ask<{ Media: AnimeDetail }>(
    `query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${CARD}
        bannerImage description(asHtml: false) duration status
        studios(isMain: true) { nodes { name } }
        trailer { id site }
        externalLinks { id site url type language }
        recommendations(sort: RATING_DESC, perPage: 10) { nodes { mediaRecommendation { ${CARD} } } }
      }
    }`,
    { id },
  )
  if (!isShown(data.Media)) throw new ApiError("This title isn't part of the vault.")
  return data.Media
}

// ---------- Words ----------

export const titleOf = (anime: Anime) => anime.title.english ?? anime.title.romaji
export const scoreOf = (anime: Anime) => (anime.averageScore ? (anime.averageScore / 10).toFixed(1) : null)

/** "Series, 24 episodes" */
export function shapeOf(anime: Anime): string {
  const format = FORMATS[anime.format as keyof typeof FORMATS] ?? "Anime"
  if (!anime.episodes || anime.format === "MOVIE") return format
  return `${format}, ${anime.episodes} ${anime.episodes === 1 ? "episode" : "episodes"}`
}

/** Descriptions come with stray HTML tags and entities; keep the words and paragraphs only */
export function plainText(html: string): string {
  const doc = new DOMParser().parseFromString(html.replace(/<br\s*\/?>/gi, "\n"), "text/html")
  return (doc.body.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim()
}
