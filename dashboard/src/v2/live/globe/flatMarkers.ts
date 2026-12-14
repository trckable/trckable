// The flat map's markers: the pins gathered by spot, and spots closer together on the screen than CLUSTER_PX one marker
// with their people added up, the way the globe gathers them (engine.ts). Pure, so it can be tested.
import { spotsOf, type Pin } from './geo'

/** Spots closer than this on the screen (CSS pixels between centres) are one marker. */
export const CLUSTER_PX = 30

export interface Marker {
  x: number
  y: number
  /** The newest visitor of the marker: a tap opens them. */
  top: Pin
  /** Everyone in it. */
  keys: string[]
  total: number
  /** How many spots it gathers (more than one: zooming in can still split it). */
  spots: number
}

export function markersOf(pins: readonly Pin[], at: (lat: number, lon: number) => [number, number]): Marker[] {
  const live = [...spotsOf(pins).values()]
    .map((g) => ({ g, at: at(g.lead.lat, g.lead.lon) }))
    .sort((a, b) => b.g.members.length - a.g.members.length || b.g.lead.last - a.g.lead.last)
  const out: Marker[] = []
  for (const { g, at: xy } of live) {
    const near = out.find((m) => Math.hypot(m.x - xy[0], m.y - xy[1]) < CLUSTER_PX)
    if (near) {
      near.keys.push(...g.members)
      near.total += g.members.length
      near.spots++
      if (g.lead.last > near.top.last) near.top = g.lead
    } else out.push({ x: xy[0], y: xy[1], top: g.lead, keys: [...g.members], total: g.members.length, spots: 1 })
  }
  return out
}
