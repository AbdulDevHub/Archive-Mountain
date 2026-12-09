// Settings live in localStorage (small, synchronous, read before first paint).

const KEY = "mc.settings"

const DEFAULTS = {
  view: "shelf", // "grid" | "shelf"
  sort: "name", // "name" | "lastRead" | "words"
  sortDir: "asc",
  theme: "dark", // library theme
  pageTheme: "light", // reader paper: "light" | "dark"
  fontSize: 18,
  ambience: "", // video file name
  volume: 0.5,
  muted: false,
  dim: 0.35,
  ambienceTimes: {}, // file name → seconds, so a long video resumes where it was
}

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }
  } catch {
    return { ...DEFAULTS }
  }
}

export const settings = load()

export function save(patch = {}) {
  Object.assign(settings, patch)
  try {
    localStorage.setItem(KEY, JSON.stringify(settings))
  } catch {
    /* storage full or blocked: settings just won't persist */
  }
}
