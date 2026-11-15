import { describe, expect, it } from 'vitest'
import { FORWARD_SPACING, isForward, pathPoint, REALM_SPACING, realmOrigin, travelMist } from './layout'

describe('realm path', () => {
  it('lays ground realms forward and sky realms up', () => {
    expect(realmOrigin(0)).toEqual([0, 0, 0])
    expect(realmOrigin(1)).toEqual([0, 0, -FORWARD_SPACING])
    expect(realmOrigin(2)).toEqual([0, 0, -2 * FORWARD_SPACING])
    expect(realmOrigin(3)).toEqual([0, REALM_SPACING, -2 * FORWARD_SPACING])
    expect(realmOrigin(5)).toEqual([0, 3 * REALM_SPACING, -2 * FORWARD_SPACING])
    expect([0, 1, 2, 3, 4].map(isForward)).toEqual([true, true, false, false, false])
  })

  it('glides low and through mist halfway along a forward journey only', () => {
    const mid = pathPoint(0.5)
    expect(mid[2]).toBeCloseTo(-FORWARD_SPACING / 2)
    expect(mid[1]).toBeLessThan(0)
    expect(travelMist(0.5)).toBeCloseTo(1)
    expect(travelMist(0)).toBeCloseTo(0)
    expect(travelMist(1)).toBeCloseTo(0)
    // rising from the lake to the pillars: straight up, no mist
    const rise = pathPoint(2.5)
    expect(rise[1]).toBeCloseTo(REALM_SPACING / 2)
    expect(travelMist(2.5)).toBe(0)
  })

  it('clamps travel to the path', () => {
    expect(pathPoint(-1)).toEqual(realmOrigin(0))
    expect(pathPoint(9)).toEqual(realmOrigin(5))
  })
})
