// The two scores Postgres gives the full app (lib/matching.ts), worked out in the browser.
// Word endings are trimmed more roughly than Postgres does, so results are close, not identical.

const words = (text) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];

/** pg_trgm similarity(): shared three-letter pieces ÷ all pieces */
export function trigramScore(a, b) {
  const pieces = (text) => {
    const set = new Set();
    for (const word of words(text)) {
      const padded = `  ${word} `;
      for (let i = 0; i < padded.length - 2; i++) set.add(padded.slice(i, i + 3));
    }
    return set;
  };
  const [x, y] = [pieces(a), pieces(b)];
  const shared = [...x].filter((piece) => y.has(piece)).length;
  return shared / (x.size + y.size - shared || 1);
}

const COMMON = new Set("a an and are as at be by for from in is it of on or our that the their to we will with you your".split(" "));
const stem = (word) => word.replace(/(ing|ed|es|s|e)$/, "");
const terms = (text) => words(text).filter((word) => !COMMON.has(word)).map(stem);

/** ts_rank() for "any of the posting's words": repeats add less each time, averaged over all the words */
export function ftsScore(resume, posting) {
  const wanted = new Set(terms(posting));
  const found = new Map();
  for (const term of terms(resume)) if (wanted.has(term)) found.set(term, (found.get(term) ?? 0) + 1);
  let total = 0;
  for (const times of found.values()) {
    let sum = 0;
    for (let i = 1; i <= times; i++) sum += 0.1 / i ** 2;
    total += sum / 1.64493406685;
  }
  return total / (wanted.size || 1);
}
