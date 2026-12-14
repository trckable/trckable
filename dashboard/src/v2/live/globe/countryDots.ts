// Which land dots of the 3D globe lie in a country, worked out from the flat map's outlines (lib/worldmap.ts) the first
// time a country is tinted and kept: the globe's dots are one fixed list, so a country's dots never change.
import { COUNTRIES, MAP_H, MAP_W } from '../../../lib/worldmap'

const RAD = Math.PI / 180

type Ring = number[]
interface Shape {
  rings: Ring[]
  box: [number, number, number, number]
}

let shapes: Map<string, Shape> | null = null
const found = new Map<string, number[]>()

/** The outlines of every country as rings of x,y pairs, parsed once. */
function load(): Map<string, Shape> {
  if (shapes) return shapes
  shapes = new Map()
  for (const [cc, d] of COUNTRIES) {
    const rings: Ring[] = []
    for (const part of d.split('M').filter(Boolean)) {
      const ring = [...part.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].flatMap((m) => [+m[1], +m[2]])
      if (ring.length >= 6) rings.push(ring)
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const r of rings) {
      for (let i = 0; i < r.length; i += 2) {
        x0 = Math.min(x0, r[i])
        x1 = Math.max(x1, r[i])
        y0 = Math.min(y0, r[i + 1])
        y1 = Math.max(y1, r[i + 1])
      }
    }
    shapes.set(cc, { rings, box: [x0, y0, x1, y1] })
  }
  return shapes
}

/** Even-odd: a point is inside when a ray from it crosses the outlines an odd number of times. */
function inside(rings: Ring[], x: number, y: number): boolean {
  let hit = false
  for (const r of rings) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit
    }
  }
  return hit
}

/** Where a place is on the flat map's 1000×500 box. */
export const flatOf = (lat: number, lon: number): [number, number] => [((lon + 180) / 360) * MAP_W, ((90 - lat) / 180) * MAP_H]

/** The countries that exist on the flat map, for the ones the globe has no outline of to be left out. */
export const hasShape = (cc: string): boolean => load().has(cc)

/**
 * The land dots in a country: the places in the globe's dot list (triples of cos latitude, sin latitude and longitude, as
 * engine.ts builds it) that lie inside its outline, as the index of each triple. The list is the same every time.
 */
export function dotsIn(cc: string, dots: Float32Array): number[] {
  const hit = found.get(cc)
  if (hit) return hit
  const out: number[] = []
  const s = load().get(cc)
  if (s) {
    for (let i = 0; i < dots.length; i += 3) {
      const [x, y] = flatOf(Math.asin(Math.max(-1, Math.min(1, dots[i + 1]))) / RAD, dots[i + 2])
      if (x < s.box[0] || x > s.box[2] || y < s.box[1] || y > s.box[3]) continue
      if (inside(s.rings, x, y)) out.push(i)
    }
  }
  found.set(cc, out)
  return out
}
