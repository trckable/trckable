// The slides' icons as pictures a canvas can draw: each is rendered once, in the colour it is wanted in, from the same
// lucide components the dialog shows.
import { Award, ExternalLink, Globe, Users, type LucideIcon } from 'lucide-react'
import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { ICON } from '../milestones/icons'
import { TITLE_ICON } from './ArtTwo'
import type { Facts } from './model'
import type { Palette } from './paint'

export type Icons = Map<string, HTMLImageElement>

async function render(I: LucideIcon, color: string): Promise<HTMLImageElement> {
  const host = document.createElement('div')
  const root = createRoot(host)
  flushSync(() => root.render(createElement(I, { size: 96, color, strokeWidth: 1.75 })))
  const svg = host.innerHTML
  root.unmount()
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  await img.decode()
  return img
}

/** The icons a slide's picture needs, by the keys the painter asks for. */
export async function iconsFor(f: Facts, p: Palette): Promise<Icons> {
  const want: [string, LucideIcon, string][] = []
  if (f.id === 'milestones') f.badges.forEach((b) => want.push([b.id, ICON[b.kind], p.bg]))
  if (f.id === 'title') want.push(['title', TITLE_ICON[f.src.title ?? 'steady_builder'], p.bg])
  if (f.id === 'outro') [Users, f.src.source ? ExternalLink : Globe, Award].forEach((I, i) => want.push([`tile${i}`, I, p.accent]))
  const out: Icons = new Map()
  await Promise.all(want.map(async ([key, I, color]) => out.set(key, await render(I, color))))
  return out
}
