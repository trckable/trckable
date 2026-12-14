import { describe, expect, it } from 'vitest'
import { flatOf, sphereRings } from './countryShapes'

describe('the countries as rings on a sphere', () => {
  it('has rings for the countries, each point on the unit sphere', () => {
    const all = sphereRings()
    expect(all.length).toBeGreaterThan(200)
    expect(new Set(all.map((r) => r.cc)).has('DE')).toBe(true)
    for (const r of all.slice(0, 40)) {
      for (let i = 0; i < r.n; i++) {
        const [cl, sl, so, co] = [r.pts[i * 4], r.pts[i * 4 + 1], r.pts[i * 4 + 2], r.pts[i * 4 + 3]]
        expect(cl * cl + sl * sl).toBeCloseTo(1, 4)
        expect(so * so + co * co).toBeCloseTo(1, 4)
      }
    }
  })

  it('puts Germany near 51 N, 10 E', () => {
    const de = sphereRings().filter((r) => r.cc === 'DE')
    const mid = de[0].pts[0] // cos of its first point's latitude
    expect(mid).toBeGreaterThan(0.5)
    expect(mid).toBeLessThan(0.7)
  })

  it('puts a place on the flat map', () => {
    expect(flatOf(0, 0)).toEqual([500, 250])
  })
})

describe('the flat map paths', () => {
  it('have no line that jumps across the whole map, and keep every country', async () => {
    const { flatPaths } = await import('./countryShapes')
    const paths = flatPaths()
    expect(paths.length).toBeGreaterThan(150)
    for (const [, d] of paths) {
      for (const piece of d.split('M').filter(Boolean)) {
        const xs = [...piece.matchAll(/(-?\d+(?:\.\d+)?),/g)].map((m) => +m[1])
        for (let i = 1; i < xs.length; i++) expect(Math.abs(xs[i] - xs[i - 1])).toBeLessThan(500)
      }
    }
  })
})
