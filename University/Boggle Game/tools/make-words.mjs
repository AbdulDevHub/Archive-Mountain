// Builds words.txt, the word list the page uses. Two lists, one word per line, split by an empty line:
//   1. everyday words: in java/wordlist.txt (the Java version's list) and in ENABLE. The computer finds these.
//   2. other real words from ENABLE. They count when a player finds them, but nobody is told they missed one.
// ENABLE is a public-domain word-game list, so names like "aaron" drop out. Offensive words are left out of both.
//
// Usage: node tools/make-words.mjs [cacheDir]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const cache = process.argv[2] || join(tmpdir(), "boggle-words")
mkdirSync(cache, { recursive: true })
const SOURCES = {
  "enable1.txt": "https://raw.githubusercontent.com/dolph/dictionary/master/enable1.txt",
  "blocked.txt": "https://raw.githubusercontent.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words/master/en",
}
async function lines(name) {
  const file = join(cache, name)
  if (!existsSync(file)) {
    const response = await fetch(SOURCES[name])
    if (!response.ok) throw new Error(`${name}: ${response.status}`)
    writeFileSync(file, await response.text())
  }
  return readFileSync(file, "utf8").split(/\r?\n/).map((w) => w.trim().toLowerCase())
}

// Slurs the public block list misses, written in ROT13 so they don't sit here in plain sight
const rot13 = (text) => text.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 84) % 26) + 97))
const EXTRA = rot13("avttre avttn snttbg snt snttl snttbgel qlxr xvxr fcvp fcvpx puvax tbbx jbt jbc qntb cnxv xnssve xnsve wnc wncf puvanzna fdhnj vawha qnexvr qnexl qnexrl fnzob zhynggb unys-oerrq terrfre uroe uror jrgonpx ubaxl ubaxvr ubaxrl cvpxnavaal ergneq ergneqrq fcnfgvp zbatby zbatbybvq genaal obpur xenhg lvq furrarl fuxfn fuvxfn tbl furirgm gvt avt cbynpx cbyr-npx jbttr yrmmvr yrfob yrm cbbs cbbsgre cbir ubzb ubzbf encr encvfg encref juber juberf uberf ub ubr oybjwbo jnax jnaxre gjng phag funt funttre fbqbzvgr fbqbzl ohttre fyhg fyntg fynt cvff penc ovgpu onfgneq qhza negb zvatr gheq fuvg shpx nefr nefrubyr gvggl gvg gvgf obbo obbof obbol cravf intvan").split(" ")

const PATTERN = new RegExp(rot13(String.raw`^(tbyyvjbt|cbbs|erqfxva|fcnm|qvyqb)|^(sntbg|tlcc|tlcfg|wrj(f|rq|vat)$|arte(b|v)(vq|cu|gh)|artebr|anmv|juber|fyhgg|ubzbfrk(rf)?$|byqfdhnj|fdhnj(s|e|f?$)|eravt|wncf|xnss?ve|qnexvrf|pbbyvr|zhyngg|bpgbebba|dhnqebba|cvpxnava|cncbbfr|tbyyljbt|pergva|zbatby)|shpx|(?<!zv)fuvg(?!nx)|phag|snttbg|avttre`))

const blocked = new Set([...(await lines("blocked.txt")), ...EXTRA].filter((w) => /^[a-z]{3,}$/.test(w)))
const ENDINGS = ["", "s", "es", "ed", "er", "ers", "ing", "ings", "y", "ies", "ish", "ery", "eries", "dom"]
const isBlocked = (word) =>
  ENDINGS.some((end) => {
    if (!word.endsWith(end)) return false
    const stem = end ? word.slice(0, -end.length) : word
    return blocked.has(stem) || (end && (blocked.has(`${stem}e`) || (stem.at(-1) === stem.at(-2) && blocked.has(stem.slice(0, -1)))))
  })

const wanted = (w) => /^[a-z]{4,16}$/.test(w) && !isBlocked(w) && !PATTERN.test(w)
const real = (await lines("enable1.txt")).filter(wanted)
const everyday = new Set(readFileSync("java/wordlist.txt", "utf8").split(/\s+/))
const common = real.filter((w) => everyday.has(w)).sort()
const rare = real.filter((w) => !everyday.has(w)).sort()
writeFileSync("words.txt", `${common.join("\n")}\n\n${rare.join("\n")}\n`)
console.log(`${common.length} everyday words, ${rare.length} others`)
