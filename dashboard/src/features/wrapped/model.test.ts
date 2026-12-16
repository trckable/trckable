import { describe, expect, it } from 'vitest'
import { year } from './fixture'
import { factsOf, ORDER, slidesOf, BADGES } from './model'
import { TITLES } from './types'

describe('the slides', () => {
  it('are the eight, in order', () => {
    expect(slidesOf(year)).toEqual(['intro', 'started', 'people', 'best', 'sources', 'milestones', 'title', 'outro'])
    expect(ORDER).toHaveLength(8)
  })

  it('leave out milestones when none were unlocked, and sources when none is known', () => {
    expect(slidesOf({ ...year, milestones: [] })).not.toContain('milestones')
    expect(slidesOf({ ...year, milestones: [] })).toHaveLength(7)
    expect(slidesOf({ ...year, source: undefined })).toContain('sources')
    expect(slidesOf({ ...year, source: undefined, country: undefined })).not.toContain('sources')
  })
})

describe('what they say', () => {
  const site = 'example.com'
  it('opens with the site and the year', () => {
    const f = factsOf('intro', year, site)
    expect(f.big).toBe('example.com, what a year.')
    expect(f.lines).toEqual(["Here's your 2026 on trckable."])
  })

  it('counts the people, and says how much more only when the server knew', () => {
    const f = factsOf('people', year, site)
    expect(f.count).toBe(12480)
    expect(f.big).toBe('12,480')
    expect(f.lines).toEqual(['3.4× more than in February'])
    expect(factsOf('people', { ...year, growth: undefined }, site).lines).toEqual([])
  })

  it('names the best day, its people, and marks it on the year', () => {
    const f = factsOf('best', year, site)
    expect(f.big).toContain('Jun 3')
    expect(f.lines).toEqual(['410 people'])
    expect(f.spark?.at).toBe(153) // June 3 is the 154th day of 2026
    expect(f.spark?.values).toBe(year.series)
  })

  it('gives the top source and the top country with its flag, one line each', () => {
    const rows = factsOf('sources', year, site).rows
    expect(rows.map((r) => r.value)).toEqual(['news.ycombinator.com', 'Germany'])
    expect(rows[1].flag).toBe('DE')
    expect(factsOf('sources', { ...year, country: undefined }, site).rows).toHaveLength(1)
  })

  it('shows the last badges and counts the rest', () => {
    const many = Array.from({ length: BADGES + 3 }, (_, i) => ({ kind: 'visitors' as const, step: String((i + 1) * 100), value: (i + 1) * 100, day: '2026-05-01' }))
    const f = factsOf('milestones', { ...year, milestones: many }, site)
    expect(f.badges).toHaveLength(BADGES)
    expect(f.more).toBe('+3 more')
    expect(factsOf('milestones', year, site).more).toBeUndefined()
  })

  it('lands the title reel on the title the server gave, whichever it is', () => {
    for (const [i, t] of TITLES.entries()) {
      const f = factsOf('title', { ...year, title: t }, site)
      expect(f.titles?.pick).toBe(i)
      expect(f.titles?.names[i]).toBe(f.big)
    }
    expect(factsOf('title', { ...year, title: undefined }, site).titles?.pick).toBe(3)
  })

  it('sums up in three lines: people, best source, title', () => {
    const f = factsOf('outro', year, site)
    expect(f.big).toBe('That was your 2026.')
    expect(f.lines).toEqual(['12,480 people', 'Best source: news.ycombinator.com', 'Your title: Fast Grower'])
    expect(factsOf('outro', { ...year, source: undefined, country: undefined }, site).lines).toHaveLength(2)
  })
})
