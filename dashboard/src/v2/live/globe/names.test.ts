import { describe, expect, it } from 'vitest'
import { namedCountries, pickNames, type Place } from './names'

const at = (cc: string, x: number, rank: number, cw = 200): Place => ({ cc, x, y: 100, w: 60, cw, ch: 80, rank })

describe('country names on the map', () => {
  it('finds the big countries with a middle on the map', () => {
    const all = namedCountries()
    const ru = all.find((n) => n.cc === 'RU')
    const de = all.find((n) => n.cc === 'DE')
    expect(ru).toBeTruthy()
    expect(all.findIndex((n) => n.cc === 'RU')).toBeLessThan(all.findIndex((n) => n.cc === 'DE'))
    expect(de?.lat).toBeGreaterThan(47)
    expect(de?.lat).toBeLessThan(55)
    expect(de?.lon).toBeGreaterThan(5)
    expect(de?.lon).toBeLessThan(15)
  })

  it('writes a name only when its country is wide enough, and never over another name', () => {
    const shown = pickNames([at('A', 100, 0), at('B', 120, 1), at('C', 400, 2, 20), at('D', 400, 3)])
    expect(shown.map((p) => p.cc)).toEqual(['A', 'D'])
  })

  it('leaves out a name a face or a count bubble covers, or touches within 4 px', () => {
    const cands = [at('A', 100, 0), at('B', 300, 1), at('C', 500, 2)]
    const shown = pickNames(cands, [{ x: 100, y: 100, r: 17 }, { x: 300, y: 100 - 5 - 17 - 3, r: 17 }])
    expect(shown.map((p) => p.cc)).toEqual(['C'])
    expect(pickNames(cands, [{ x: 100, y: 100 - 5 - 17 - 5, r: 17 }]).map((p) => p.cc)).toContain('A')
  })
})
