// A slide as a picture: the same facts and the same art the dialog draws, on a canvas at the size of a post or a
// square, to save, copy or hand to the share sheet. The colours are the page's own (the theme in use), read once.
import { calm, linePoints, RIBBON, WORLD, scatter } from './art'
import { iconsFor, type Icons } from './icons'
import type { Facts } from './model'
import { copy } from './copy'
import { mix, paintArt } from './paintArt'

export interface Palette {
  bg: string
  surface: string
  text: string
  muted: string
  accent: string
  line: string
  font: string
  /** The seven chart colours: the slides' colour worlds. */
  ch: string[]
}

export const SIZES = { post: { w: 1200, h: 627 }, square: { w: 1080, h: 1080 } } as const
export type Size = keyof typeof SIZES

/** The theme's colours as the element shows them. */
export function paletteOf(el: Element): Palette {
  const css = getComputedStyle(el)
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  return {
    bg: v('--bg', '#0b0d10'),
    surface: v('--surface', '#15181c'),
    text: v('--text', '#f4f6f5'),
    muted: v('--text-2', '#9aa5a0'),
    accent: v('--accent', '#b8ff3c'),
    line: v('--border', '#2a312e'),
    font: css.fontFamily || 'system-ui, sans-serif',
    ch: [1, 2, 3, 4, 5, 6, 7].map((n) => v(`--ch-${n}`, '#3987e5')),
  }
}

/** A country's flag as the two letters that make an emoji. */
export const flagEmoji = (code: string) => (code.length === 2 ? String.fromCodePoint(...Array.from(code.toUpperCase(), (c) => 0x1f1a5 + c.charCodeAt(0))) : '')

type Ctx = CanvasRenderingContext2D

/** The lines `text` takes at the font set on ctx, in `width`. */
export function wrap(ctx: Pick<Ctx, 'measureText'>, text: string, width: number): string[] {
  const out: string[] = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > width) {
      out.push(line)
      line = word
    } else line = next
  }
  return line ? [...out, line] : out
}

interface Block {
  h: number
  draw: (x: number, y: number) => void
}

function text(ctx: Ctx, color: string, size: number, weight: number, p: Palette, words: string, width: number, lh = 1.25, maxLines = 4): Block {
  const font = `${weight} ${size}px ${p.font}`
  ctx.font = font
  const lines = wrap(ctx, words, width).slice(0, maxLines)
  return {
    h: lines.length * size * lh,
    draw: (x, y) => {
      ctx.font = font
      ctx.fillStyle = color
      ctx.textBaseline = 'top'
      lines.forEach((l, i) => ctx.fillText(l, x, y + i * size * lh))
    },
  }
}

/** The big text, shrunk until it holds in the lines it is given. */
function big(ctx: Ctx, p: Palette, words: string, width: number, base: number, color: string): Block {
  let size = base
  for (; size > base / 3; size -= 4) {
    ctx.font = `800 ${size}px ${p.font}`
    const lines = wrap(ctx, words, width)
    if (lines.length <= 3 && lines.every((l) => ctx.measureText(l).width <= width)) break
  }
  return text(ctx, color, size, 800, p, words, width, 1, 3)
}

function pill(ctx: Ctx, p: Palette, world: string, words: string, size: number): Block {
  const font = `700 ${size}px ${p.font}`
  ctx.font = font
  const w = ctx.measureText(words).width + size * 1.4
  return {
    h: size * 1.9,
    draw: (x, y) => {
      ctx.fillStyle = world
      ctx.beginPath()
      ctx.roundRect(x, y, w, size * 1.9, size)
      ctx.fill()
      ctx.font = font
      ctx.fillStyle = p.bg
      ctx.textBaseline = 'middle'
      ctx.fillText(words, x + size * 0.7, y + size * 0.97)
    },
  }
}

/** The three facts of the outro, in tiles side by side. */
function tiles(ctx: Ctx, p: Palette, f: Facts, icons: Icons, width: number, size: number): Block {
  const gap = size * 0.5
  const w = (width - gap * (f.lines.length - 1)) / f.lines.length
  const h = size * 6.6
  return {
    h,
    draw: (x, y) => {
      f.lines.forEach((l, i) => {
        const tx = x + i * (w + gap)
        ctx.fillStyle = mix(p.bg, 'transparent', 70)
        ctx.beginPath()
        ctx.roundRect(tx, y, w, h, size * 0.6)
        ctx.fill()
        const icon = icons.get(`tile${i}`)
        if (icon) ctx.drawImage(icon, tx + size * 0.7, y + size * 0.7, size * 1.3, size * 1.3)
        // The text is set small enough that its longest word fits the tile.
        const room = w - size * 1.4
        ctx.font = `700 ${size}px ${p.font}`
        const longest = Math.max(...l.split(/\s+/).map((word) => ctx.measureText(word).width))
        const fit = longest > room ? (size * room) / longest : size
        ctx.font = `700 ${fit}px ${p.font}`
        ctx.fillStyle = p.text
        ctx.textBaseline = 'top'
        wrap(ctx, l, room)
          .slice(0, 3)
          .forEach((line, k) => ctx.fillText(line, tx + size * 0.7, y + size * 2.3 + k * fit * 1.2))
      })
    },
  }
}

/** The year's line as a bright ribbon over the whole picture. */
function ribbon(ctx: Ctx, f: Facts, p: Palette, w: number, h: number) {
  const pts = linePoints(calm(f.spark?.values ?? []), RIBBON.top, RIBBON.bottom)
  ctx.save()
  ctx.scale(w / 400, h / 400)
  ctx.beginPath()
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.restore()
  ctx.strokeStyle = p.accent
  ctx.globalAlpha = 0.85
  ctx.lineWidth = Math.min(w, h) * 0.012
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.shadowColor = p.accent
  ctx.shadowBlur = 30
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.globalAlpha = 1
}

/** The blocks of words a slide carries. */
function blocksOf(ctx: Ctx, f: Facts, p: Palette, world: string, icons: Icons, width: number, unit: number): Block[] {
  const out: Block[] = []
  const hero = f.id === 'intro' || f.id === 'outro'
  if (f.kicker) out.push(text(ctx, mix(world, p.text, 72), unit * 0.036, 700, p, f.kicker.toUpperCase(), width, 1.3, 2))
  if (f.big) out.push(big(ctx, p, f.big, width, unit * (hero ? 0.15 : 0.16), f.titles ? p.accent : p.text))
  for (const line of f.id === 'outro' ? [] : f.lines) out.push(f.id === 'people' ? pill(ctx, p, world, line, unit * 0.04) : text(ctx, p.muted, unit * 0.045, 500, p, line, width, 1.3, 3))
  for (const r of f.rows) out.push(text(ctx, p.text, unit * 0.06, 700, p, `${r.flag ? flagEmoji(r.flag) + ' ' : ''}${r.value}`, width, 1.2, 2))
  if (f.more) out.push(text(ctx, p.muted, unit * 0.04, 500, p, f.more, width))
  if (f.id === 'outro') out.push(tiles(ctx, p, f, icons, width, unit * 0.038))
  return out
}

/** Draws the slide on a canvas of `size`; `brand` says the small Powered by line stays on. */
export function paintSlide(canvas: HTMLCanvasElement, f: Facts, domain: string, size: Size, p: Palette, brand: boolean, icons: Icons = new Map()) {
  const { w, h } = SIZES[size]
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error(copy.failed)
  const wide = w > h
  const unit = Math.min(w, h)
  const pad = Math.round(unit * 0.08)
  const world = WORLD[f.id] === 'accent' ? p.accent : p.ch[(WORLD[f.id] as number) - 1]
  // The colour world, and a little grain.
  try {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, mix(world, p.bg, 34))
    g.addColorStop(0.72, mix(world, p.bg, 9))
    ctx.fillStyle = g
  } catch {
    ctx.fillStyle = p.bg
  }
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = p.text
  ctx.globalAlpha = 0.05
  for (let i = 0; i < 5000; i++) ctx.fillRect(scatter(i, 3) * w, scatter(i, 4) * h, 1.5, 1.5)
  ctx.globalAlpha = 1
  const outro = f.id === 'outro'
  if (outro) ribbon(ctx, f, p, w, h)

  // The words go left and the art right on a wide picture; the art goes on top of a square one.
  const tx = pad
  let ty = pad
  let tw = w - pad * 2
  let th = h - pad * 2
  if (outro) th -= h * 0.2 // the ribbon has the band below the words
  if (!outro && wide) {
    tw = w * 0.46 - pad
    const art = h * 0.84
    paintArt(ctx, f, p, world, icons, w * 0.5 + (w * 0.5 - pad - art) / 2, (h - art) / 2, art)
  } else if (!outro) {
    const art = w * 0.56
    paintArt(ctx, f, p, world, icons, (w - art) / 2, pad * 0.9, art)
    ty = pad * 0.9 + art + pad * 0.3
    th = h - ty - pad
  }
  const blocks = blocksOf(ctx, f, p, world, icons, tw, unit)
  const gap = unit * 0.03
  const total = blocks.reduce((n, b) => n + b.h, 0) + gap * Math.max(0, blocks.length - 1)
  let y = ty + Math.max(0, (th - total) / 2)
  for (const b of blocks) {
    b.draw(tx, y)
    y += b.h + gap
  }
  ctx.textBaseline = 'alphabetic'
  ctx.font = `600 ${unit * 0.03}px ${p.font}`
  ctx.fillStyle = p.muted
  ctx.fillText(domain, pad, pad * 0.8)
  if (brand) {
    ctx.textAlign = 'right'
    ctx.fillText(copy.poweredBy, w - pad, h - pad * 0.55)
    ctx.textAlign = 'left'
  }
}

/** The slide as a PNG at an address the share helpers can fetch (a blob: the caller revokes it). */
export async function slideURL(f: Facts, domain: string, size: Size, p: Palette, brand: boolean): Promise<string> {
  const canvas = document.createElement('canvas')
  paintSlide(canvas, f, domain, size, p, brand, await iconsFor(f, p))
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
  if (!blob) throw new Error(copy.failed)
  return URL.createObjectURL(blob)
}
