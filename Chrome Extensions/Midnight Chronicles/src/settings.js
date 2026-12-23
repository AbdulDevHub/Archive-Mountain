// Settings live in localStorage (small, synchronous, read before first paint).

const KEY = "mc.settings"

const DEFAULTS = {
  view: "shelf", // "grid" | "shelf"
  sort: "name", // "name" | "lastRead" | "words"
  sortDir: "asc",
  pageTheme: "light", // reader paper: "light" | "dark"
  fontSize: 18,
  ambience: "", // scene id: "builtin:…", "file:…" or "none" ("" = the first included scene)
  volume: 0.5,
  muted: false,
  dim: 0.35, // darkening over a scene that has none of its own
  dims: {}, // scene id → darkening picked for it
  ambienceTimes: {}, // scene id → seconds, so a long video resumes where it was
  sfx: true, // book sounds (shelf, cover, pages)
  sfxVolume: 0.8,
  voice: "", // reading voice ("" = the default)
  engine: "", // where the voice runs: "webgpu" | "wasm" ("" = the graphics chip if there is one)
  speed: 1,
  voiceVolume: 1,
  listenTip: false, // the "click any sentence" tip has been shown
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
