/** How the original game scores its three candidates. Weights and bars are copied from the Twine file. */
export const CANDIDATES = [
  { level: 1, name: "Linda", who: "White woman", weight: 85, bar: 625 },
  { level: 2, name: "John", who: "White man", weight: 100, bar: 600 },
  { level: 3, name: "Tyson", who: "Black man", weight: 75, bar: 650 },
]
export const FIRST = "Level 1 - The White Female Character"
export const REVEAL = "Reveal"
export const QUESTIONS = 4
/** Every answer is marked 1, 2 or 3 */
export const TOP_MARK = 3

/**
 * @param {{ level: number, weight: number, bar: number }} candidate
 * @param {{ marks: number[], atmosphere: number, walkedOut: boolean }} run
 */
export function resultFor({ weight, bar }, { marks, atmosphere, walkedOut }) {
  if (walkedOut) return { points: 0, atmosphere: "Confusion", bonus: 0, verdict: "Walked Out" }
  const points = marks.reduce((sum, mark) => sum + mark * weight, 0)
  return {
    points,
    atmosphere: atmosphere === 100 ? "Positive" : atmosphere === 50 ? "Neutral" : "Negative",
    bonus: atmosphere,
    verdict: points > bar ? "Hired" : "Rejected",
  }
}

/** The fewest marks, out of 12, that got this candidate hired */
export const marksNeeded = ({ weight, bar }) => Math.floor(bar / weight) + 1
