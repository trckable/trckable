import { describe, expect, it } from 'vitest'
import { makeRing, sphereRings } from './countryShapes'
import { clipRing, OUT, REAL, type View } from './horizon'

const RAD = Math.PI / 180
const view = (lat: number, lon: number): View => ({ sp: Math.sin(lat * RAD), cp: Math.cos(lat * RAD), lo: Math.sin(lon * RAD), co: Math.cos(lon * RAD) })
/** [lat, lon] corners of a box, counter-clockwise on the map (east, then north, then west). */
const box = (lat0: number, lat1: number, lon0: number, lon1: number): [number, number][] => [[lat0, lon0], [lat0, lon1], [lat1, lon1], [lat1, lon0]]

const points = (m: number) => Array.from({ length: m }, (_, i) => [OUT[i * 2], OUT[i * 2 + 1]] as const)
const onRim = (p: readonly [number, number]) => Math.abs(Math.hypot(p[0], p[1]) - 1) < 1e-3

describe('a ring cut at the horizon', () => {
  it('gives nothing for a country fully behind the globe', () => {
    expect(clipRing(makeRing('XX', box(-10, 10, 80, 100)), view(0, -90))).toBe(0)
  })

  it('keeps a ring that is fully in sight as it is', () => {
    const m = clipRing(makeRing('XX', box(-10, 10, -10, 10)), view(0, 0))
    expect(m).toBe(5) // its four corners, and back to the first
    expect(points(m).some(onRim)).toBe(false)
  })

  it.each([true, false])('keeps a ring that straddles the horizon on the visible side, closed by a short arc along the rim (counter-clockwise %s)', (ccw) => {
    const ll = box(-10, 10, 80, 100)
    const m = clipRing(makeRing('XX', ccw ? ll : [...ll].reverse()), view(0, 0))
    expect(m).toBeGreaterThan(4)
    const all = points(m)
    // Every point faces the viewer: inside the disc, so a height above it exists.
    for (const [x, y] of all) expect(x * x + y * y).toBeLessThanOrEqual(1 + 1e-4)
    // The part of the box that shows is the one on the near side of 90 degrees east: x never goes past the rim point.
    for (const [x] of all) expect(x).toBeGreaterThan(0.9)
    const rim = all.filter(onRim)
    expect(rim.length).toBeGreaterThan(2)
    // The arc is the short one between where the ring leaves and comes back: under half a turn, in small steps.
    const angles = rim.map(([x, y]) => Math.atan2(y, x))
    expect(Math.max(...angles) - Math.min(...angles)).toBeLessThan(Math.PI)
    const sorted = [...angles].sort((a, b) => a - b)
    for (let i = 1; i < sorted.length; i++) expect(sorted[i] - sorted[i - 1]).toBeLessThan(Math.PI / 18)
  })

  it('does not stroke the arc along the rim, nor a stretch on the date line', () => {
    const m = clipRing(makeRing('XX', box(-10, 10, 80, 100)), view(0, 0))
    const rimEdges = Array.from({ length: m }, (_, i) => i).filter((i) => i > 0 && onRim(points(m)[i]) && onRim(points(m)[i - 1]))
    expect(rimEdges.length).toBeGreaterThan(0)
    for (const i of rimEdges) expect(REAL[i]).toBe(0)
    const seam = clipRing(makeRing('XX', [[-10, 180], [10, 180], [10, 170], [-10, 170]]), view(0, 180))
    expect(Array.from(REAL.slice(0, seam)).filter((r) => r === 0).length).toBeGreaterThan(1)
  })

  it('draws a ring that holds the middle of the view', () => {
    // A cap round the north pole, seen from above it: all in sight, no rim.
    const cap: [number, number][] = Array.from({ length: 12 }, (_, i) => [60, i * 30 - 180] as [number, number])
    const m = clipRing(makeRing('XX', cap), view(90, 0))
    expect(m).toBe(13)
    expect(points(m).some(onRim)).toBe(false)
  })

  // Every side, in four bands: together it is seconds of sums, and a busy machine gives one test only five.
  it.each([[-80, -44], [-40, -4], [0, 36], [40, 80]])('never fills the whole ball: a country on the rim is closed the short way, seen from latitude %i to %i', (south, north) => {
    const rings = sphereRings()
    for (let lat = south; lat <= north; lat += 4) {
      for (let lon = -180; lon < 180; lon += 4) {
        const from = view(lat, lon)
        for (const r of rings) {
          const m = clipRing(r, from)
          let a = 0
          for (let k = 0; k < m; k++) {
            const j = (k + 1) % m
            a += OUT[k * 2] * OUT[j * 2 + 1] - OUT[j * 2] * OUT[k * 2 + 1]
          }
          if (Math.abs(a) / 2 > Math.PI * 0.85) expect(`${r.cc} at ${lat},${lon}`).toBe('')
        }
      }
    }
  })
})
