// Country names written on the land, on both maps: which countries have one, where, and which of them fit on the screen
// without running into each other. The places come from the map's own shapes (lib/worldmap.ts), the words from the page's
// country names (lib/format.ts), so they follow the page's language.
import { COUNTRIES, MAP_H, MAP_W } from '../../../lib/worldmap'
import { countryName } from '../../../lib/format'

/** The name's size in pixels, and an average width of one capital at that size (with its spacing). */
export const NAME_PX = 10
const CHAR_PX = 6.6

/** A country with its main body's middle and size, in the flat map's 1000×500 units, and in degrees. */
export interface Named {
  cc: string
  fx: number
  fy: number
  /** Width and height of the main body on the flat map. */
  fw: number
  fh: number
  lat: number
  lon: number
}

let list: Named[] | null = null

/** The countries' main bodies (the largest ring of each, not one cut by the date line), biggest first. */
export function namedCountries(): Named[] {
  if (list) return list
  const out: (Named & { area: number })[] = []
  for (const [cc, d] of COUNTRIES) {
    let best: (Named & { area: number }) | null = null
    for (const part of d.split('M').filter(Boolean)) {
      const raw = [...part.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) => [+m[1], +m[2]])
      const n = raw.length
      if (n < 3) continue
      // A body cut by the date line is joined up again: each point is taken the short way round from the one before.
      const pts: number[][] = []
      for (let i = 0; i < n; i++) {
        let x = raw[i][0]
        if (i) while (x - pts[i - 1][0] > MAP_W / 2) x -= MAP_W
        if (i) while (x - pts[i - 1][0] < -MAP_W / 2) x += MAP_W
        pts.push([x, raw[i][1]])
      }
      if (Math.abs(pts[n - 1][0] - pts[0][0]) > MAP_W / 2) continue
      let a = 0
      let cx = 0
      let cy = 0
      let x0 = Infinity
      let x1 = -Infinity
      let y0 = Infinity
      let y1 = -Infinity
      for (let i = 0; i < n; i++) {
        const [x, y] = pts[i]
        const [u, v] = pts[(i + 1) % n]
        const k = x * v - u * y
        a += k
        cx += (x + u) * k
        cy += (y + v) * k
        x0 = Math.min(x0, x)
        x1 = Math.max(x1, x)
        y0 = Math.min(y0, y)
        y1 = Math.max(y1, y)
      }
      const area = Math.abs(a) / 2
      if (area < 1 || (best && area <= best.area)) continue
      const fx = (((cx / (3 * a)) % MAP_W) + MAP_W) % MAP_W
      const fy = cy / (3 * a)
      best = { cc, fx, fy, fw: x1 - x0, fh: y1 - y0, lat: 90 - (fy / MAP_H) * 180, lon: (fx / MAP_W) * 360 - 180, area }
    }
    if (best) out.push(best)
  }
  out.sort((p, q) => q.area - p.area)
  list = out
  return list
}

const words = new Map<string, string>()

/** A country's name as written on the map: capitals. */
export function nameText(cc: string): string {
  let w = words.get(cc)
  if (!w) {
    w = countryName(cc).toUpperCase()
    words.set(cc, w)
  }
  return w
}

/** The width a name takes. */
export const nameWidth = (text: string): number => text.length * CHAR_PX

/** A name placed on the screen: its middle, its box, and how much of the screen its country takes (the bigger wins a clash). */
export interface Place {
  cc: string
  x: number
  y: number
  w: number
  /** The country's own width and height on the screen: its name is written only when it fits. */
  cw: number
  ch: number
  rank: number
}

/** A face or count bubble on the screen: its middle and radius. A name under it, or within a few pixels of it, is not written. */
export interface Spot {
  x: number
  y: number
  r: number
}

const PIN_AIR = 4

/** Whether a pin (with its air) touches the box a name would take. */
const covers = (p: Spot, n: Place): boolean => {
  const dx = Math.max(Math.abs(p.x - n.x) - n.w / 2, 0)
  const dy = Math.max(Math.abs(p.y - n.y) - NAME_PX / 2, 0)
  return Math.hypot(dx, dy) < p.r + PIN_AIR
}

/** The names to write: those that fit inside their country's body, and then, biggest country first, those that do not run into one already chosen. */
export function pickNames(cands: readonly Place[], pins: readonly Spot[] = []): Place[] {
  const taken: Place[] = []
  const sorted = cands.slice().sort((p, q) => p.rank - q.rank)
  for (const c of sorted) {
    if (c.cw < c.w * 0.85 || c.ch < NAME_PX * 1.4) continue
    if (pins.some((p) => covers(p, c))) continue
    const hit = taken.some((t) => Math.abs(t.x - c.x) < (t.w + c.w) / 2 + 6 && Math.abs(t.y - c.y) < NAME_PX + 4)
    if (!hit) taken.push(c)
  }
  return taken
}

/** The names to write on the flat map at this zoom: each in the middle of its country, those on the stage only. */
export function flatNames(w: number, h: number, cx: number, cy: number, sc: number, pins: readonly Spot[] = []): Place[] {
  if (!w) return []
  const cands = namedCountries().map((n, i): Place => ({ cc: n.cc, x: w / 2 + (n.fx - cx) * sc, y: h / 2 + (n.fy - cy) * sc, w: nameWidth(nameText(n.cc)), cw: n.fw * sc, ch: n.fh * sc, rank: i }))
  return pickNames(cands, pins).filter((p) => p.x > 0 && p.x < w && p.y > 0 && p.y < h)
}
