// The slides' art on a canvas, in the same 400-unit square (art.ts) the dialog draws in.
import { GHOST, LINE } from '../../brand/logo'
import { tag } from '../../i18n'
import { dateFmt } from '../../lib/format'
import { centerOf, dotsOf, linePoints, MAP_SCALE, mapPaths, monthly, sealPath, stackDots, U } from './art'
import type { Icons } from './icons'
import type { Facts } from './model'
import type { Palette } from './paint'

type Ctx = CanvasRenderingContext2D

/** `a` over `b` at `pct` percent: any CSS colour the page uses. */
export const mix = (a: string, b: string, pct: number) => `color-mix(in srgb, ${a} ${pct}%, ${b})`

function ghost(ctx: Ctx, p: Palette, world: string) {
  ctx.strokeStyle = world
  ctx.globalAlpha = 0.35
  ctx.lineWidth = 2
  for (const r of [90, 138, 186]) {
    ctx.beginPath()
    ctx.arc(200, 215, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.save()
  ctx.translate(40, 52)
  ctx.scale(5, 5)
  ctx.fillStyle = p.accent
  ctx.fill(new Path2D(GHOST))
  ctx.fillStyle = p.bg
  for (const x of [25.5, 38.5]) {
    ctx.beginPath()
    ctx.arc(x, 29, 3.6, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.strokeStyle = p.bg
  ctx.lineWidth = 3.2
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.stroke(new Path2D(LINE))
  ctx.restore()
}

function calendar(ctx: Ctx, p: Palette, f: Facts, world: string) {
  const day = f.src.start ?? ''
  const month = dateFmt(tag ?? 'en-US', { month: 'long', timeZone: 'UTC' }).format(new Date(day + 'T12:00:00Z'))
  const weekday = dateFmt(tag ?? 'en-US', { weekday: 'long', timeZone: 'UTC' }).format(new Date(day + 'T12:00:00Z'))
  ctx.fillStyle = p.surface
  ctx.beginPath()
  ctx.roundRect(16, 32, 368, 344, 24)
  ctx.fill()
  ctx.fillStyle = world
  ctx.beginPath()
  ctx.roundRect(16, 32, 368, 62, [24, 24, 0, 0])
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.fillStyle = p.bg
  ctx.font = `800 28px ${p.font}`
  ctx.fillText(month.toUpperCase(), 200, 74)
  ctx.fillStyle = p.accent
  ctx.font = `800 200px ${p.font}`
  ctx.fillText(String(Number(day.slice(8, 10))), 200, 280)
  ctx.fillStyle = p.muted
  ctx.font = `500 26px ${p.font}`
  ctx.fillText(weekday, 200, 342)
  ctx.fillStyle = p.muted
  for (const x of [112, 268]) {
    ctx.beginPath()
    ctx.roundRect(x, 12, 20, 48, 10)
    ctx.fill()
  }
  ctx.textAlign = 'left'
}

function dots(ctx: Ctx, f: Facts, world: string) {
  ctx.fillStyle = world
  for (const d of stackDots(monthly(f.src.series, f.src.year))) {
    ctx.globalAlpha = d.m % 2 ? 0.72 : 1
    ctx.beginPath()
    ctx.arc(d.x, d.y, 3.6, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function pin(ctx: Ctx, p: Palette, f: Facts, world: string) {
  const pts = linePoints(f.spark?.values ?? [])
  if (pts.length === 0) return
  const line = () => {
    ctx.beginPath()
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  }
  line()
  ctx.lineTo(376, 340)
  ctx.lineTo(24, 340)
  ctx.closePath()
  ctx.globalAlpha = 0.22
  ctx.fillStyle = world
  ctx.fill()
  ctx.globalAlpha = 1
  line()
  ctx.strokeStyle = world
  ctx.lineWidth = 4
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.stroke()
  const at = pts[f.spark?.at ?? -1]
  if (!at) return
  ctx.save()
  ctx.shadowColor = world
  ctx.shadowBlur = 24
  ctx.fillStyle = world
  ctx.strokeStyle = p.bg
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(at[0], at[1], 8, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  const x = Math.min(U - 70, Math.max(70, at[0]))
  ctx.fillStyle = world
  ctx.beginPath()
  ctx.roundRect(x - 58, at[1] - 67, 116, 30, 15)
  ctx.fill()
  ctx.fillStyle = p.bg
  ctx.font = `700 15px ${p.font}`
  ctx.textAlign = 'center'
  ctx.fillText(f.lines[0] ?? '', x, at[1] - 47)
  ctx.textAlign = 'left'
}

function sources(ctx: Ctx, p: Palette, f: Facts, world: string) {
  if (f.src.source) {
    ctx.fillStyle = p.surface
    ctx.beginPath()
    ctx.roundRect(128, 6, 144, 144, 32)
    ctx.fill()
    ctx.fillStyle = world
    ctx.textAlign = 'center'
    ctx.font = `800 80px ${p.font}`
    ctx.fillText(f.src.source.replace(/^www\./, '').charAt(0).toUpperCase(), 200, 106)
    ctx.textAlign = 'left'
  }
  const code = f.src.country?.toUpperCase()
  ctx.save()
  ctx.translate(0, 190)
  ctx.scale(MAP_SCALE, MAP_SCALE)
  ctx.lineCap = 'round'
  for (const [c, d] of mapPaths()) {
    ctx.fillStyle = c === code ? world : mix(p.text, 'transparent', 22)
    const r = c === code ? 2.5 : 1.6
    for (const [x, y] of dotsOf(d)) {
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const mid = code ? centerOf(code) : null
  if (mid) {
    ctx.strokeStyle = world
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(mid[0], mid[1], 22, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

function medals(ctx: Ctx, p: Palette, f: Facts, world: string, icons: Icons) {
  const cols = Math.min(3, f.badges.length)
  const cell = 368 / cols
  const d = Math.min(150, cell * 0.86)
  const rows = Math.ceil(f.badges.length / cols)
  const step = d + 58
  const top = (U - rows * step + 58 - d) / 2
  f.badges.forEach((b, i) => {
    const cx = 200 + ((i % cols) - (cols - 1) / 2) * cell
    const cy = top + Math.floor(i / cols) * step + d / 2
    const g = ctx.createRadialGradient(cx - 28, cy - 30, 4, cx, cy, d / 2)
    g.addColorStop(0, mix(world, 'white', 55))
    g.addColorStop(1, world)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(cx, cy, d / 2, 0, Math.PI * 2)
    ctx.fill()
    const icon = icons.get(b.id)
    if (icon) ctx.drawImage(icon, cx - d * 0.23, cy - d * 0.23, d * 0.46, d * 0.46)
    ctx.textAlign = 'center'
    ctx.fillStyle = p.text
    ctx.font = `700 14px ${p.font}`
    ctx.fillText(b.text.length > 16 ? b.text.slice(0, 15) + '…' : b.text, cx, cy + d / 2 + 20)
    ctx.fillStyle = p.muted
    ctx.font = `500 12px ${p.font}`
    ctx.fillText(b.day, cx, cy + d / 2 + 37)
  })
  ctx.textAlign = 'left'
}

function seal(ctx: Ctx, p: Palette, icons: Icons) {
  ctx.save()
  ctx.shadowColor = mix(p.accent, 'transparent', 45)
  ctx.shadowBlur = 24
  ctx.fillStyle = p.accent
  ctx.fill(new Path2D(sealPath(200, 200, 168, 150)))
  ctx.restore()
  ctx.strokeStyle = p.bg
  ctx.lineWidth = 3
  ctx.setLineDash([2, 9])
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(200, 200, 126, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  const icon = icons.get('title')
  if (icon) ctx.drawImage(icon, 144, 144, 112, 112)
}

/** Draws a slide's art in the square at (x, y) of `size` pixels. The outro's art is its ribbon, drawn by the caller. */
export function paintArt(ctx: Ctx, f: Facts, p: Palette, world: string, icons: Icons, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / U, size / U)
  switch (f.id) {
    case 'intro':
      ghost(ctx, p, world)
      break
    case 'started':
      calendar(ctx, p, f, world)
      break
    case 'people':
      dots(ctx, f, world)
      break
    case 'best':
      pin(ctx, p, f, world)
      break
    case 'sources':
      sources(ctx, p, f, world)
      break
    case 'milestones':
      medals(ctx, p, f, world, icons)
      break
    case 'title':
      seal(ctx, p, icons)
      break
  }
  ctx.restore()
}
