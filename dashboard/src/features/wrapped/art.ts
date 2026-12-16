// The geometry of the slides' art, in one 400-unit square, shared by the SVG the dialog draws and the canvas the
// pictures are painted on: the two cannot drift apart. Pure functions of the site's real numbers.
import { COUNTRIES, MAP_W } from '../../lib/worldmap'
import { dotPaths } from '../../views/mapDots'
import type { SlideId } from './model'

export const U = 400
export type Pt = readonly [number, number]

/** Each slide's colour world: a palette token (`accent`, or a chart colour by number). */
export const WORLD: Record<SlideId, 'accent' | number> = { intro: 'accent', started: 1, people: 3, best: 4, sources: 7, milestones: 5, title: 2, outro: 'accent' }
export const worldVar = (id: SlideId) => (WORLD[id] === 'accent' ? 'var(--accent)' : `var(--ch-${WORLD[id]})`)

/** A small deterministic scatter in [0, 1): the same site shows the same art, every time. */
export const scatter = (i: number, salt = 0) => {
  const x = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

/** People of each month, from the daily line that starts on January 1. */
export function monthly(series: number[], year: number): number[] {
  const out = new Array<number>(12).fill(0)
  series.forEach((n, i) => {
    out[new Date(Date.UTC(year, 0, 1 + i)).getUTCMonth()] += n
  })
  return out
}

export const DOT_TOTAL = 400
const PER_ROW = 2
const PITCH = 9

/** One dot for each ~N people, stacked in twelve columns, one per month: the shape of the year. */
export function stackDots(months: number[], total = DOT_TOTAL): { x: number; y: number; m: number }[] {
  const sum = months.reduce((a, b) => a + b, 0)
  const out: { x: number; y: number; m: number }[] = []
  months.forEach((n, m) => {
    const count = sum > 0 ? Math.round((n / sum) * total) : 0
    for (let i = 0; i < count; i++) out.push({ x: 30 + m * 31.5 + (i % PER_ROW) * PITCH, y: 372 - Math.floor(i / PER_ROW) * PITCH, m })
  })
  return out
}

/** The year's line across the square, with room above for the pin and its tag. */
export function linePoints(values: number[], top = 110, bottom = 340): Pt[] {
  const max = Math.max(1, ...values)
  const n = Math.max(1, values.length - 1)
  return values.map((v, i) => [24 + (i / n) * 352, bottom - (v / max) * (bottom - top)] as const)
}
export const pathOf = (pts: readonly Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')

/** A scalloped seal, like a stamp: teeth alternate between the two radii. */
export function sealPath(cx: number, cy: number, outer: number, inner: number, teeth = 16): string {
  let d = ''
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2 - Math.PI / 2
    const r = i % 2 ? inner : outer
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`
  }
  return d + 'Z'
}

/** The dot map: each country's dots as one path (the world map's own), and the dots of one country as points. */
export const MAP_PITCH = 5
const DOTS = new Map(dotPaths(COUNTRIES, MAP_W, MAP_PITCH))
export const mapPaths = () => [...DOTS.entries()]
export const MAP_SCALE = U / MAP_W
export const MAP_H = 396 * MAP_SCALE

export function dotsOf(path: string): Pt[] {
  return [...path.matchAll(/M(-?[\d.]+),(-?[\d.]+)h0/g)].map((m) => [Number(m[1]), Number(m[2]) - 12] as const)
}

/** Where a country's dots sit, as the middle of them, in the map's own units; null for a country the map does not draw. */
export function centerOf(code: string): Pt | null {
  const path = DOTS.get(code.toUpperCase())
  if (!path) return null
  const pts = dotsOf(path)
  if (pts.length === 0) return null
  return [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length]
}

/** The calendar page's three lines: month, day number, weekday, in the page's language. */
export function pageOf(day: string, month: (d: string) => string, weekday: (d: string) => string) {
  return { month: month(day), num: String(Number(day.slice(8, 10))), weekday: weekday(day) }
}

/** The line for a ribbon, with spikes pulled in (to 1.5 times the 90th percentile) and smoothed by the week: the art only, never the numbers. */
export function calm(values: number[]): number[] {
  if (values.length === 0) return values
  const cap = 1.5 * [...values].sort((x, y) => x - y)[Math.floor((values.length - 1) * 0.9)]
  // A week's average of each day, so the day-to-day wobble does not scribble.
  return values.map((_, i) => {
    const week = values.slice(Math.max(0, i - 3), i + 4)
    return Math.min(week.reduce((n, v) => n + v, 0) / week.length, cap)
  })
}

/** Where the outro's ribbon runs, in the card's 400 units: a band below the words. */
export const RIBBON = { top: 318, bottom: 386 }
