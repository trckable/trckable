// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Site } from '../../lib/api'

let reduced = false
vi.mock('../../lib/motion', () => ({ reducedMotion: () => reduced, useCountUp: (n?: number) => ({ v: n ?? 0, intro: false }), useTween: (n: number) => n }))

import { year } from './fixture'
import WrappedDialog, { tapTarget } from './Wrapped'
import { SLIDE_MS } from './useStory'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const site = { id: 's1', domain: 'example.com' } as Site
let root: Root
let host: HTMLDivElement
let closed = 0

const render = (data = year) => act(() => root.render(<WrappedDialog site={site} data={data} onClose={() => closed++} />))
const slide = () => document.querySelector('.wr-slide')?.className.replace('wr-slide ', '') ?? ''
const key = (k: string) => act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })))
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const button = (label: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)

beforeEach(() => {
  vi.useFakeTimers()
  reduced = false
  closed = 0
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  document.querySelectorAll('.leaving').forEach((n) => n.remove()) // the dialog's fading copy
  vi.useRealTimers()
})

describe('the story', () => {
  it('opens on the intro, with a segment for each slide', () => {
    render()
    expect(slide()).toBe('wr-intro')
    expect(document.querySelectorAll('.wr-progress li')).toHaveLength(8)
    expect(document.querySelector('.wr-big')?.textContent).toBe('example.com, what a year.')
  })

  it('goes to the next slide by itself, every five seconds', () => {
    render()
    wait(SLIDE_MS - 100)
    expect(slide()).toBe('wr-intro')
    wait(100)
    expect(slide()).toBe('wr-started')
    wait(SLIDE_MS)
    expect(slide()).toBe('wr-people')
  })

  it('holds while paused and goes on when played', () => {
    render()
    act(() => button('Pause')?.click())
    wait(SLIDE_MS * 3)
    expect(slide()).toBe('wr-intro')
    act(() => button('Play')?.click())
    wait(SLIDE_MS)
    expect(slide()).toBe('wr-started')
  })

  it('moves with the arrow keys and holds with Space', () => {
    render()
    key('ArrowRight')
    key('ArrowRight')
    expect(slide()).toBe('wr-people')
    key('ArrowLeft')
    expect(slide()).toBe('wr-started')
    key(' ')
    wait(SLIDE_MS * 2)
    expect(slide()).toBe('wr-started')
  })

  it('moves with a tap: the left third goes back, the rest goes on', () => {
    expect(tapTarget(0.1)).toBe('prev')
    expect(tapTarget(0.34)).toBe('next')
    expect(tapTarget(0.9)).toBe('next')
  })

  it('closes with Escape', () => {
    render()
    act(() => void document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    expect(closed).toBe(1)
  })

  it('has no milestones slide when none were unlocked', () => {
    render({ ...year, milestones: [] })
    expect(document.querySelectorAll('.wr-progress li')).toHaveLength(7)
    for (let i = 0; i < 7; i++) key('ArrowRight')
    expect(slide()).toBe('wr-outro')
    key('ArrowLeft')
    expect(slide()).toBe('wr-title')
    key('ArrowLeft')
    expect(slide()).toBe('wr-sources') // the milestones slide is not between them
  })

  it('stays on the last slide', () => {
    render()
    for (let i = 0; i < 12; i++) key('ArrowRight')
    expect(slide()).toBe('wr-outro')
    wait(SLIDE_MS * 2)
    expect(slide()).toBe('wr-outro')
    expect(button('Next')?.disabled).toBe(true)
  })
})

describe('with reduced motion', () => {
  it('never moves by itself, has no pause, and shows the numbers as they are', () => {
    reduced = true
    render()
    wait(SLIDE_MS * 3)
    expect(slide()).toBe('wr-intro')
    expect(button('Pause')).toBeNull()
    key('ArrowRight')
    key('ArrowRight')
    expect(document.querySelector('.wr-big')?.textContent).toBe('12,480')
    expect(document.querySelector('.wr-confetti')).toBeNull()
  })
})
