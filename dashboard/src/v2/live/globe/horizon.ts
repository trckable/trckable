// A country's ring cut at the globe's horizon. The ring is clipped to the visible hemisphere where each edge crosses the
// great circle at the rim (the exact point, not a guess), and where it leaves and comes back the outline follows the rim
// itself, the way the hidden part of the ring went round behind the globe (its angle added up step by step): never straight
// across, and never the long way round, which would fill the whole ball with land.
import type { Ring } from './countryShapes'

/** The view: sin and cos of the latitude in the middle, and of its longitude. */
export interface View {
  sp: number
  cp: number
  lo: number
  co: number
}

/** The longest ring has under 800 points; each hidden stretch adds at most a half turn of arc. */
const MAX = 2048
const X = new Float32Array(MAX)
const Y = new Float32Array(MAX)
const Z = new Float32Array(MAX)
/** The clipped outline in unit-disc coordinates (x right, y up), and for each point whether the edge into it is a real border. */
export const OUT = new Float32Array(MAX * 4)
export const REAL = new Uint8Array(MAX * 2)

const TAU = Math.PI * 2
/** The rim is walked in steps of this many radians. */
const STEP = Math.PI / 36

/** An angle brought into -π..π: the short way round. */
const turn = (a: number) => a - TAU * Math.round(a / TAU)

/** Clips a ring to what faces the viewer. Returns how many points are in OUT (0: the ring is out of sight). */
export function clipRing(ring: Ring, v: View, out: Float32Array = OUT, real: Uint8Array = REAL): number {
  const { n, pts, seam } = ring
  let front = -1
  for (let i = 0; i < n; i++) {
    const k = i * 4
    const sl = pts[k + 2] * v.co - pts[k + 3] * v.lo // the longitude away from the view's
    const cl = pts[k + 3] * v.co + pts[k + 2] * v.lo
    X[i] = pts[k] * sl
    Y[i] = v.cp * pts[k + 1] - v.sp * pts[k] * cl
    Z[i] = v.sp * pts[k + 1] + v.cp * pts[k] * cl
    if (Z[i] > 0 && front < 0) front = i
  }
  if (front < 0) return 0
  let m = 0
  const put = (x: number, y: number, r: number) => {
    out[m * 2] = x
    out[m * 2 + 1] = y
    real[m++] = r
  }
  put(X[front], Y[front], 0)
  // The angle walked so far along the hidden stretch (each step the short way), from where the ring left the rim.
  let sweep = 0
  let last = 0
  let was = true
  for (let j = 1; j <= n; j++) {
    const i = (front + j) % n
    const p = (i + n - 1) % n
    const f = Z[i] > 0
    const border = seam[p] ? 0 : 1
    if (f && was) {
      put(X[i], Y[i], border)
    } else if (f !== was) {
      // The edge crosses the rim: the point on it where it does.
      const t = Z[p] / (Z[p] - Z[i])
      let cx = X[p] + t * (X[i] - X[p])
      let cy = Y[p] + t * (Y[i] - Y[p])
      const len = Math.hypot(cx, cy) || 1
      cx /= len
      cy /= len
      const at = Math.atan2(cy, cx)
      if (was) {
        put(cx, cy, border)
        sweep = 0
        last = at
        sweep += turn(Math.atan2(Y[i], X[i]) - last)
        last = Math.atan2(Y[i], X[i])
      } else {
        // Back in sight: along the rim the way the hidden stretch went round.
        const exit = at - (sweep + turn(at - last))
        const d = at - exit
        const steps = Math.ceil(Math.abs(d) / STEP)
        for (let s = 1; s < steps; s++) put(Math.cos(exit + (d * s) / steps), Math.sin(exit + (d * s) / steps), 0)
        put(cx, cy, 0)
        put(X[i], Y[i], border)
      }
    } else {
      const a = Math.atan2(Y[i], X[i])
      sweep += turn(a - last)
      last = a
    }
    was = f
  }
  return m
}
