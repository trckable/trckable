// What a person can do with a slide: save it as a picture (post or square), or send it on. The picture is drawn here
// from the slide's facts (paint.ts) and handed to the same helpers the share studio uses.
import { Download, Share2 } from 'lucide-react'
import { useState, type RefObject } from 'react'
import { toast } from '../../components/Toast'
import { fail } from '../../lib/api'
import { fmtInt } from '../../lib/format'
import { canCopyImage, canShareImage, copyImage, saveImage, shareImage } from '../share/image'
import { OPENERS } from '../share/post'
import { copy } from './copy'
import type { Facts } from './model'
import { paletteOf, slideURL, SIZES, type Size } from './paint'
import type { Wrapped } from './types'

interface Props {
  facts: Facts
  data: Wrapped
  domain: string
  /** The element whose colours the picture takes. */
  stage: RefObject<HTMLElement | null>
  n: number
}

/** The slide as a picture at an address, run through `handle`; the address is let go after. */
async function picture(p: Props, size: Size, handle: (url: string, name: string) => Promise<unknown>) {
  const stage = p.stage.current
  if (!stage) return
  const url = await slideURL(p.facts, p.domain, size, paletteOf(stage), !p.data.hide_brand)
  try {
    await handle(url, `${p.domain}-wrapped-${p.data.year}-${p.n}-${size}.png`)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function WrappedActions(p: Props) {
  const [more, setMore] = useState(false)
  const run = (size: Size, handle: (url: string, name: string) => Promise<unknown>) => picture(p, size, handle).catch((e: unknown) => fail(e))
  const text = copy.postText(p.domain, p.data.year, fmtInt(p.data.people))
  const site = `https://${p.domain}`
  const open = (place: 'x' | 'linkedin') => {
    window.open(OPENERS[place]?.(text, site), '_blank', 'noopener,noreferrer')
    // LinkedIn takes the link only: the words are on the clipboard to paste.
    if (place === 'linkedin') void navigator.clipboard?.writeText(text).then(() => toast(copy.copied))
  }
  return (
    <div className="wr-actions">
      <div className="wr-row">
        {(Object.keys(SIZES) as Size[]).map((size) => (
          <button key={size} type="button" className="btn" aria-label={copy.download(copy.save[size])} title={copy.download(copy.save[size])} onClick={() => run(size, (url, name) => saveImage(url, name))}>
            <Download size={15} strokeWidth={1.75} aria-hidden="true" />
            {copy.save[size]}
          </button>
        ))}
        <button type="button" className="btn" aria-expanded={more} onClick={() => setMore((m) => !m)}>
          <Share2 size={15} strokeWidth={1.75} aria-hidden="true" />
          {copy.share}
        </button>
      </div>
      {more && (
        <div className="wr-row wr-more">
          {canCopyImage() && (
            <button type="button" className="btn ghost" onClick={() => run('post', (url) => copyImage(url).then(() => toast(copy.copied)))}>
              {copy.copyImage}
            </button>
          )}
          {canShareImage() && (
            <button type="button" className="btn ghost" onClick={() => run('post', (url, name) => shareImage(url, name, text))}>
              {copy.shareImage}
            </button>
          )}
          <button type="button" className="btn ghost" onClick={() => open('x')}>
            {copy.postOnX}
          </button>
          <button type="button" className="btn ghost" onClick={() => open('linkedin')}>
            {copy.postOnLinkedIn}
          </button>
        </div>
      )}
    </div>
  )
}
