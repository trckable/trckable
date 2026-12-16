// A slide as a picture: the same facts the dialog draws, drawn on a canvas at the size of a post or a square, to save,
// copy or hand to the share sheet. The colours are the page's own (the theme in use), read once from the stage.
import { copy } from './copy'
import type { Facts } from './model'

export interface Palette {
  bg: string
  text: string
  muted: string
  accent: string
  line: string
  font: string
}

export const SIZES = { post: { w: 1200, h: 627 }, square: { w: 1080, h: 1080 } } as const
export type Size = keyof typeof SIZES

/** The theme's colours as the element shows them. */
export function paletteOf(el: Element): Palette {
  const css = getComputedStyle(el)
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  return { bg: v('--bg', '#0b0d0c'), text: v('--text', '#f4f6f5'), muted: v('--text-2', '#9aa5a0'), accent: v('--accent', '#3ddc84'), line: v('--border', '#2a312e'), font: css.fontFamily || 'system-ui, sans-serif' }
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
  draw: (y: number) => void
}

/** The big text, shrunk until it holds in three lines. */
function bigBlock(ctx: Ctx, p: Palette, text: string, width: number, base: number, x: number): Block {
  let size = base
  let lines: string[] = []
  for (; size > base / 3; size -= 4) {
    ctx.font = `700 ${size}px ${p.font}`
    lines = wrap(ctx, text, width)
    if (lines.length <= 3 && lines.every((l) => ctx.measureText(l).width <= width)) break
  }
  const lh = size * 1.12
  return {
    h: lines.length * lh,
    draw: (y) => {
      ctx.font = `700 ${size}px ${p.font}`
      ctx.fillStyle = p.text
      ctx.textBaseline = 'top'
      lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh))
    },
  }
}

const textBlock = (ctx: Ctx, color: string, font: string, text: string, width: number, x: number, lh: number): Block => {
  ctx.font = font
  const lines = wrap(ctx, text, width)
  return {
    h: lines.length * lh,
    draw: (y) => {
      ctx.font = font
      ctx.fillStyle = color
      ctx.textBaseline = 'top'
      lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh))
    },
  }
}

function sparkBlock(ctx: Ctx, p: Palette, spark: NonNullable<Facts['spark']>, width: number, h: number, x: number): Block {
  const max = Math.max(1, ...spark.values)
  const at = (i: number) => [x + (i / Math.max(1, spark.values.length - 1)) * width, h - (spark.values[i] / max) * (h - 12) - 6] as const
  return {
    h,
    draw: (y) => {
      ctx.save()
      ctx.translate(0, y)
      ctx.strokeStyle = p.accent
      ctx.lineWidth = 4
      ctx.lineJoin = 'round'
      ctx.beginPath()
      spark.values.forEach((_, i) => (i === 0 ? ctx.moveTo(...at(i)) : ctx.lineTo(...at(i))))
      ctx.stroke()
      if (spark.at >= 0 && spark.at < spark.values.length) {
        ctx.fillStyle = p.accent
        ctx.beginPath()
        ctx.arc(...at(spark.at), 9, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    },
  }
}

/** Draws the facts on a canvas of `size`; `brand` says the small Powered by line stays on. */
export function paintSlide(canvas: HTMLCanvasElement, f: Facts, domain: string, size: Size, p: Palette, brand: boolean) {
  const { w, h } = SIZES[size]
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error(copy.failed)
  const pad = Math.round(w * 0.08)
  const width = w - pad * 2
  const unit = Math.min(w, h)
  ctx.fillStyle = p.bg
  ctx.fillRect(0, 0, w, h)
  // A soft glow in the corner: rings of the accent, each a little fainter than the next one out.
  ctx.fillStyle = p.accent
  ctx.globalAlpha = 0.022
  for (let k = 0; k < 8; k++) {
    ctx.beginPath()
    ctx.arc(w * 0.85, h * 0.05, unit * (0.85 - k * 0.1), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  const blocks: Block[] = []
  const gap = unit * 0.035
  if (f.kicker) blocks.push(textBlock(ctx, p.accent, `600 ${unit * 0.034}px ${p.font}`, f.kicker.toUpperCase(), width, pad, unit * 0.045))
  if (f.big && !f.titles) blocks.push(bigBlock(ctx, p, f.big, width, unit * (f.id === 'intro' || f.id === 'outro' ? 0.14 : 0.16), pad))
  for (const line of f.lines) blocks.push(textBlock(ctx, p.muted, `500 ${unit * 0.042}px ${p.font}`, line, width, pad, unit * 0.058))
  for (const r of f.rows) blocks.push(textBlock(ctx, p.text, `600 ${unit * 0.05}px ${p.font}`, `${r.flag ? flagEmoji(r.flag) + ' ' : ''}${r.label}: ${r.value}`, width, pad, unit * 0.07))
  for (const b of f.badges) blocks.push(textBlock(ctx, p.text, `600 ${unit * 0.045}px ${p.font}`, `${b.text} · ${b.day}`, width, pad, unit * 0.065))
  if (f.more) blocks.push(textBlock(ctx, p.muted, `500 ${unit * 0.04}px ${p.font}`, f.more, width, pad, unit * 0.055))
  if (f.titles) f.titles.names.forEach((n, i) => blocks.push(textBlock(ctx, i === f.titles?.pick ? p.accent : p.muted, `${i === f.titles?.pick ? 700 : 500} ${unit * 0.045}px ${p.font}`, n, width, pad, unit * 0.065)))
  if (f.spark) blocks.push(sparkBlock(ctx, p, f.spark, width, unit * 0.2, pad))

  const total = blocks.reduce((n, b) => n + b.h, 0) + gap * (blocks.length - 1)
  let y = Math.max(pad * 1.2, (h - total) / 2)
  for (const b of blocks) {
    b.draw(y)
    y += b.h + gap
  }
  ctx.textBaseline = 'alphabetic'
  ctx.font = `600 ${unit * 0.03}px ${p.font}`
  ctx.fillStyle = p.muted
  ctx.fillText(domain, pad, pad * 0.9)
  if (brand) {
    ctx.textAlign = 'right'
    ctx.fillText(copy.poweredBy, w - pad, h - pad * 0.6)
    ctx.textAlign = 'left'
  }
}

/** The slide as a PNG at an address the share helpers can fetch (a blob: the caller revokes it). */
export async function slideURL(f: Facts, domain: string, size: Size, p: Palette, brand: boolean): Promise<string> {
  const canvas = document.createElement('canvas')
  paintSlide(canvas, f, domain, size, p, brand)
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
  if (!blob) throw new Error(copy.failed)
  return URL.createObjectURL(blob)
}
