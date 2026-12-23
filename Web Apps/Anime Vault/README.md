# Anime Vault: Find Your Next Anime

Stand in front of a round wall of trending covers and drag it, use the arrow keys, or press Surprise Me to let it spin and stop on one. Below it are the episodes airing this week in your own time zone, a search across every series and film, and a vault where you keep what you want to watch, are watching or have finished.

**[Open Anime Vault](https://archive-mountain.netlify.app/projects/anime-vault/)**

![Anime Vault](./Screenshot.png)

## Run It

```bash
pnpm install
pnpm dev
```

Built with Next.js, TypeScript and plain CSS (the wall is CSS 3D, with no 3D library). `pnpm build` writes a static site to `out/`.

- **Data** comes from the free [AniList API](https://docs.anilist.co/), straight from the browser. Adult titles are left out. Answers are kept for the visit, since AniList allows about 30 requests a minute.
- **First view**: the build saves the trending list into the page, so covers show at once.
- **Your vault** stays in your browser. There are no accounts.
