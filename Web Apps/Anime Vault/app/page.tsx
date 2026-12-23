import App from "@/components/App"
import { fetchStart } from "@/lib/anilist"

export default async function Home() {
  // A copy from build time gives the page something to show at once. The build must not depend on AniList being up.
  const snapshot = await fetchStart().catch(() => null)
  return <App snapshot={snapshot} />
}
