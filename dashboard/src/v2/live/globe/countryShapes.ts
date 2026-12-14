// The countries' outlines (lib/worldmap.ts, the flat map's paths) in the two forms the maps need: where a place is on the
// flat 1000×500 box, and each ring as unit-sphere numbers ready for the 3D globe to turn and project every frame. The rings
// are worked out once, the first time the globe draws.
import { COUNTRIES, MAP_H, MAP_W } from '../../../lib/worldmap'

const RAD = Math.PI / 180

/** Where a place is on the flat map's 1000×500 box. */
export const flatOf = (lat: number, lon: number): [number, number] => [((lon + 180) / 360) * MAP_W, ((90 - lat) / 180) * MAP_H]

/** One ring of a country, ready for the globe. */
export interface Ring {
  cc: string
  n: number
  /** Four numbers a point: cos lat, sin lat, sin lon, cos lon. */
  pts: Float32Array
  /** True when the ring runs counter-clockwise as seen from outside the sphere (north up): its inside is on the left. */
  ccw: boolean
  /** For each point, 1 when the edge to the next lies on the date line (the map's cut, not a coast): it is not stroked. */
  seam: Uint8Array
  /** A cap round the ring: its middle as a unit vector, and the sine of the cap's angle (1 when the cap is a hemisphere or more). A ring whose cap is wholly behind the view is skipped without a look. */
  mid: [number, number, number]
  sinr: number
  /** The cap's angle in radians. */
  rad: number
}

/** A ring from its points as [lat, lon] in degrees. */
export function makeRing(cc: string, ll: readonly (readonly [number, number])[]): Ring {
  const n = ll.length
  const pts = new Float32Array(n * 4)
  const seam = new Uint8Array(n)
  let area = 0
  let prev = ll[0][1]
  for (let i = 0; i < n; i++) {
    const [lat, lon] = ll[i]
    pts[i * 4] = Math.cos(lat * RAD)
    pts[i * 4 + 1] = Math.sin(lat * RAD)
    pts[i * 4 + 2] = Math.sin(lon * RAD)
    pts[i * 4 + 3] = Math.cos(lon * RAD)
    const [lat2, lon2] = ll[(i + 1) % n]
    seam[i] = (Math.abs(lon) > 179.9 && Math.abs(lon2) > 179.9 && Math.sign(lon) === Math.sign(lon2)) || (Math.abs(lat) > 89.9 && Math.abs(lat2) > 89.9) ? 1 : 0
    // The area on the flat map, with the longitude unwrapped across the date line: its sign is the ring's direction.
    let x = lon
    while (x - prev > 180) x -= 360
    while (x - prev < -180) x += 360
    prev = x
    let nx = ll[(i + 1) % n][1]
    while (nx - x > 180) nx -= 360
    while (nx - x < -180) nx += 360
    area += x * lat2 - nx * lat
  }
  let mx = 0
  let my = 0
  let mz = 0
  for (let i = 0; i < n; i++) {
    mx += pts[i * 4] * pts[i * 4 + 2]
    my += pts[i * 4 + 1]
    mz += pts[i * 4] * pts[i * 4 + 3]
  }
  const len = Math.hypot(mx, my, mz) || 1
  mx /= len
  my /= len
  mz /= len
  let low = 1
  for (let i = 0; i < n; i++) low = Math.min(low, mx * pts[i * 4] * pts[i * 4 + 2] + my * pts[i * 4 + 1] + mz * pts[i * 4] * pts[i * 4 + 3])
  const rad = Math.acos(Math.max(-1, Math.min(1, low)))
  return { cc, n, pts, ccw: area > 0, seam, mid: [mx, my, mz], sinr: rad >= Math.PI / 2 ? 1 : Math.sin(rad), rad }
}

let rings: Ring[] | null = null

/** Every ring of every country, parsed once. */
export function sphereRings(): Ring[] {
  if (rings) return rings
  rings = []
  for (const [cc, d] of COUNTRIES) {
    for (const part of d.split('M').filter(Boolean)) {
      const xy = [...part.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)]
      // A closed path repeats its first point as the last: the ring closes on its own.
      const n = xy.length > 1 && xy[0][0] === xy[xy.length - 1][0] ? xy.length - 1 : xy.length
      if (n < 3) continue
      const ll = xy.slice(0, n).map((m): [number, number] => [90 - (+m[2] / MAP_H) * 180, (+m[1] / MAP_W) * 360 - 180])
      rings.push(makeRing(cc, ll))
    }
  }
  return rings
}

let flat: [string, string][] | null = null

/** The countries' paths for the flat map: a ring that crosses the date line (its points jump from one side of the map to the other) is cut there into pieces, so no stroke runs across the whole map. */
export function flatPaths(): [string, string][] {
  if (flat) return flat
  flat = COUNTRIES.map(([cc, d]) => {
    const out: string[] = []
    for (const part of d.split('M').filter(Boolean)) {
      const pts = [...part.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) => [+m[1], +m[2]])
      if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts.pop()
      const n = pts.length
      const cuts = pts.map((p, i) => Math.abs(p[0] - pts[(i + 1) % n][0]) > MAP_W / 2).map((c, i) => (c ? i + 1 : -1)).filter((i) => i >= 0)
      if (!cuts.length) {
        out.push('M' + pts.map((p) => p.join(',')).join('L') + 'Z')
        continue
      }
      // Start just after a cut and walk the ring round, closing a piece at each cut.
      const start = cuts[0] % n
      let piece: number[][] = []
      for (let k = 0; k < n; k++) {
        const i = (start + k) % n
        piece.push(pts[i])
        if (cuts.includes(i + 1)) {
          if (piece.length > 2) out.push('M' + piece.map((p) => p.join(',')).join('L') + 'Z')
          piece = []
        }
      }
      if (piece.length > 2) out.push('M' + piece.map((p) => p.join(',')).join('L') + 'Z')
    }
    return [cc, out.join('')]
  })
  return flat
}

/** The grid: a line every 30 degrees, on the flat map's own box. */
export const GRID = (() => {
  let d = ''
  for (let lon = -150; lon <= 150; lon += 30) d += `M${((lon + 180) / 360) * MAP_W},0V${MAP_H}`
  for (let lat = -60; lat <= 60; lat += 30) d += `M0,${((90 - lat) / 180) * MAP_H}H${MAP_W}`
  return d
})()
