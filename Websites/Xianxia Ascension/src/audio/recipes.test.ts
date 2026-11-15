import { describe, expect, it } from 'vitest'
import { AMBIENCE, realmWeights } from './recipes'

describe('ambience mix', () => {
  it('has a recipe per realm', () => {
    expect(AMBIENCE).toHaveLength(6)
  })

  it('crossfades between neighbouring realms and sums to 1', () => {
    expect(realmWeights(0)).toEqual([1, 0, 0, 0, 0, 0])
    const w = realmWeights(2.25)
    expect(w[2]).toBeCloseTo(0.75)
    expect(w[3]).toBeCloseTo(0.25)
    expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1)
    // clamped at both ends
    expect(realmWeights(-3)[0]).toBe(1)
    expect(realmWeights(9)[5]).toBe(1)
  })
})
