/** What the page remembers between visits. Does nothing if the browser blocks storage */
export const store = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(`boggle.${key}`))
    } catch {
      return null
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`boggle.${key}`, JSON.stringify(value))
    } catch {}
  },
  remove(key) {
    try {
      localStorage.removeItem(`boggle.${key}`)
    } catch {}
  },
}
