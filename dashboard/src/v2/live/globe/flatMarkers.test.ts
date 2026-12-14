import { describe, expect, it } from 'vitest'
import { markersOf } from './flatMarkers'
import type { Pin } from './geo'

const pin = (key: string, city: string, last = 1): Pin => ({ key, cc: 'DE', city, path: '/', lat: 0, lon: { A: 0, B: 0.1 }[city] ?? 90, last, sig: key, crowd: 1 })
const at = (_lat: number, lon: number): [number, number] => [lon * 10, 0]

describe('the flat map markers', () => {
  it('make one marker for each spot, with its people added up', () => {
    const m = markersOf([pin('1', 'A'), pin('2', 'A'), pin('3', 'C')], at)
    expect(m.map((x) => x.total).sort()).toEqual([1, 2])
  })

  it('gather spots that are close on the screen, and say how many spots', () => {
    const m = markersOf([pin('1', 'A'), pin('2', 'B', 5), pin('3', 'C')], at)
    expect(m).toHaveLength(2)
    const both = m.find((x) => x.total === 2)
    expect(both?.spots).toBe(2)
    expect(both?.top.key).toBe('2')
  })
})
