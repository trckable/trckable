// A visitor's face as SVG text, for the globe's canvas to draw as a picture. The face is the one the journey and the
// lists show (components/visitor/face.tsx): its elements are written out here as markup, with no React renderer needed.
import type { ReactNode } from 'react'
import { faceOf } from '../../../components/visitor/face'
import { hueOf } from '../../../lib/visitor'

type El = { type: unknown; props: Record<string, unknown> }

const KEEP = new Set(['viewBox'])
const attr = (k: string) => (KEEP.has(k) ? k : k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()))

function write(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(write).join('')
  const el = node as El
  if (typeof el.type !== 'string') return ''
  const { children, ...rest } = el.props
  const attrs = Object.entries(rest)
    .filter(([k, v]) => v !== undefined && v !== null && k !== 'aria-hidden' && k !== 'focusable')
    .map(([k, v]) => ` ${attr(k)}="${String(v)}"`)
    .join('')
  const inner = write(children as ReactNode)
  return inner ? `<${el.type}${attrs}>${inner}</${el.type}>` : `<${el.type}${attrs}/>`
}

const cache = new Map<string, string>()

/** The face of an id as a data address an image can load. */
export function faceSrc(id: string): string {
  let src = cache.get(id)
  if (!src) {
    const svg = write(faceOf(id)).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
    src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    cache.set(id, src)
  }
  return src
}

/** The soft tint behind a face, the one the lists give it (55% saturation, 86% light on the visitor's hue), as a colour the canvas takes. */
export function faceTint(id: string): string {
  const h = hueOf(id)
  const sat = 0.55
  const light = 0.86
  const a = sat * Math.min(light, 1 - light)
  const ch = (n: number) => {
    const k = (n + h / 30) % 12
    return (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))).toFixed(3)
  }
  return `color(srgb ${ch(0)} ${ch(8)} ${ch(4)})`
}
