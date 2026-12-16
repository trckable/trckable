import { describe, expect, it } from 'vitest'
import { SLIDE_MS, step, TICK_MS } from './useStory'

const at = (i: number, t = 0) => ({ i, t })

describe('the story clock', () => {
  it('moves on after five seconds', () => {
    let s = at(0)
    for (let n = 0; n < SLIDE_MS / TICK_MS - 1; n++) s = step(s, { type: 'tick' }, 8)
    expect(s).toEqual(at(0, SLIDE_MS - TICK_MS))
    expect(step(s, { type: 'tick' }, 8)).toEqual(at(1))
  })

  it('stays on the last slide, full', () => {
    expect(step(at(7, SLIDE_MS - TICK_MS), { type: 'tick' }, 8)).toEqual(at(7, SLIDE_MS))
    expect(step(at(7, SLIDE_MS), { type: 'tick' }, 8)).toEqual(at(7, SLIDE_MS))
  })

  it('goes back and forward from the start of a slide, and stops at the ends', () => {
    expect(step(at(3, 2000), { type: 'next' }, 8)).toEqual(at(4))
    expect(step(at(3, 2000), { type: 'prev' }, 8)).toEqual(at(2))
    expect(step(at(0, 900), { type: 'prev' }, 8)).toEqual(at(0))
    expect(step(at(7, 100), { type: 'next' }, 8)).toEqual(at(7, 100))
    expect(step(at(0), { type: 'go', i: 99 }, 8)).toEqual(at(7))
  })
})
