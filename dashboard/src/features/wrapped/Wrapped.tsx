// Wrapped: the year as a story of slides, in one dialog. Each slide lasts five seconds; the progress segments on top
// show where it is. Tap the left or right of the picture, or use the arrow keys, to move; Space (or the pause
// button) holds it; Escape closes. With reduced motion nothing moves by itself.
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react'
import { useEffect, useMemo, useRef, type MouseEvent } from 'react'
import { Modal } from '../../kit/Modal'
import { reducedMotion } from '../../lib/motion'
import type { Site } from '../../lib/api'
import { copy } from './copy'
import { factsOf, slidesOf } from './model'
import { Slide } from './Slide'
import type { Wrapped } from './types'
import { SLIDE_MS, useStory } from './useStory'
import { WrappedActions } from './WrappedActions'
import './Wrapped.css'

/** The slide a tap at `x` (0 to 1 across the picture) moves to: the left third goes back. */
export const tapTarget = (x: number): 'prev' | 'next' => (x < 1 / 3 ? 'prev' : 'next')

/** A segment of the progress bar: filled, running or still to come. */
export function stateOf(k: number, on: number): 'done' | 'now' | '' {
  if (k === on) return 'now'
  return k < on ? 'done' : ''
}

export default function WrappedDialog({ site, data, onClose }: { site: Site; data: Wrapped; onClose: () => void }) {
  const reduced = reducedMotion()
  const ids = useMemo(() => slidesOf(data), [data])
  const all = useMemo(() => ids.map((id) => factsOf(id, data, site.domain)), [ids, data, site.domain])
  const story = useStory(ids.length, reduced)
  const { next, prev, toggle } = story
  const stage = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === ' ' && !(e.target instanceof Element && e.target.closest('button, a, input'))) {
        e.preventDefault()
        toggle()
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [next, prev, toggle])
  const tap = (e: MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    if (tapTarget((e.clientX - box.left) / Math.max(1, box.width)) === 'prev') prev()
    else next()
  }
  return (
    <Modal label={copy.dialog(data.year, site.domain)} className="wr-modal" focus="box" onClose={onClose}>
      <div className="wr-top">
        <ol className="wr-progress" aria-label={copy.step(story.i + 1, ids.length)}>
          {ids.map((id, k) => (
            <li key={id} className={stateOf(k, story.i)}>
              <i style={k === story.i && !reduced ? { transform: `scaleX(${Math.min(1, story.t / SLIDE_MS)})` } : undefined} />
            </li>
          ))}
        </ol>
        <div className="wr-bar">
          <span className="wr-site">{site.domain}</span>
          {!reduced && (
            <button type="button" className="btn icon ghost" aria-label={story.paused ? copy.play : copy.pause} onClick={toggle}>
              {story.paused ? <Play size={17} strokeWidth={1.75} aria-hidden="true" /> : <Pause size={17} strokeWidth={1.75} aria-hidden="true" />}
            </button>
          )}
          <button type="button" className="btn icon ghost" aria-label={copy.close} onClick={onClose}>
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
      {/* The arrow keys do the same, and the buttons below; a tap is the touch way. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div ref={stage} className="wr-stage" onClick={tap}>
        <Slide key={ids[story.i]} f={all[story.i]} />
      </div>
      <div className="wr-nav">
        <button type="button" className="btn icon ghost" aria-label={copy.prev} disabled={story.i === 0} onClick={prev}>
          <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <span className="wr-count">{copy.step(story.i + 1, ids.length)}</span>
        <button type="button" className="btn icon ghost" aria-label={copy.next} disabled={story.i === ids.length - 1} onClick={next}>
          <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
      <WrappedActions facts={all[story.i]} data={data} domain={site.domain} stage={stage} n={story.i + 1} />
    </Modal>
  )
}
