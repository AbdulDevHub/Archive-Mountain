// Minimal promise wrapper around IndexedDB.
// Stores:
//   kv:       misc values ("libraryRoot" and "ambienceRoot" directory handles)
//   progress: { id, block, pct, lastRead, finished } keyed by story file name
//   meta:     { id, key, meta } parsed-story cache keyed by file name; `key` = size|lastModified
//   covers:   rendered marbled papers (JPEG Blobs) keyed by marble version|seed|pattern
// Every call resolves to undefined (or []) if IndexedDB is unavailable, so callers never crash.

let dbPromise = null

function open() {
  dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open("midnight-chronicles", 2)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv")
      if (!db.objectStoreNames.contains("progress")) db.createObjectStore("progress", { keyPath: "id" })
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "id" })
      if (!db.objectStoreNames.contains("covers")) db.createObjectStore("covers")
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

async function run(store, mode, fn, fallback) {
  try {
    const db = await open()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode)
      const req = fn(tx.objectStore(store))
      tx.oncomplete = () => resolve(req?.result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  } catch (error) {
    console.warn("IndexedDB unavailable:", error)
    return fallback
  }
}

export const db = {
  get: (store, key) => run(store, "readonly", (s) => s.get(key)),
  put: (store, value, key) => run(store, "readwrite", (s) => (key === undefined ? s.put(value) : s.put(value, key))),
  delete: (store, key) => run(store, "readwrite", (s) => s.delete(key)),
  all: (store) => run(store, "readonly", (s) => s.getAll(), []),
  clear: (store) => run(store, "readwrite", (s) => s.clear()),
}
