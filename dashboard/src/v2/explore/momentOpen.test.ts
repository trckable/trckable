import { describe, expect, it } from 'vitest'
import type { Point } from '../../lib/api'
import { addressOf, indexOfMoment, momentQuery, neighbour, spanOf, titleOfMoment } from './momentOpen'

const pt = (t: string): Point => ({ t, visitors: 1, pageviews: 1 })
const late = '2026-12-01T00:00'
const days = ['2026-09-28', '2026-09-29', '2026-09-30'].map((d) => pt(`${d}T00:00`))
const hours = [13, 14, 15].map((h) => pt(`2026-09-30T${h}:00`))

describe('the address of a moment', () => {
  it('names a day by its date and an hour by its date and hour', () => {
    expect(addressOf('day', '2026-09-30T00:00')).toBe('2026-09-30')
    expect(addressOf('hour', '2026-09-30T14:00')).toBe('2026-09-30T14:00')
  })
  it('finds the point it names, and nothing for a wrong, old or other-kind value', () => {
    expect(indexOfMoment(days, 'day', '2026-09-29', late)).toBe(1)
    expect(indexOfMoment(hours, 'hour', '2026-09-30T15:00', late)).toBe(2)
    expect(indexOfMoment(days, 'day', '2026-01-01', late)).toBe(-1)
    expect(indexOfMoment(days, 'day', '2026-09-29T10:00', late)).toBe(-1)
    expect(indexOfMoment(hours, 'hour', '2026-09-30', late)).toBe(-1)
    expect(indexOfMoment(days, 'day', undefined, late)).toBe(-1)
  })
})

describe('what a moment asks for', () => {
  const range = { from: '2026-09-01', to: '2026-10-10' }
  it('an hour is one day with its hour', () => {
    expect(momentQuery({ from: '', to: '' }, 'hour', '2026-09-30T14:00', range, [])).toMatchObject({ from: '2026-09-30', to: '2026-09-30', hour: 14 })
  })
  it('a day has no hour; a week is seven days and a month its own, cut to the period', () => {
    expect(momentQuery({ from: '', to: '' }, 'day', '2026-09-30T00:00', range, []).hour).toBeUndefined()
    expect(spanOf('week', '2026-09-28T00:00', range)).toEqual({ from: '2026-09-28', to: '2026-10-04' })
    expect(spanOf('week', '2026-08-31T00:00', range)).toEqual({ from: '2026-09-01', to: '2026-09-06' })
    expect(spanOf('month', '2026-10-01T00:00', range)).toEqual({ from: '2026-10-01', to: '2026-10-10' })
  })
  it('carries the filters', () => {
    const f = [{ dim: 'country', value: 'DE' }]
    expect(momentQuery({ from: '', to: '' }, 'day', '2026-09-30', range, f).filters).toEqual(f)
  })
})

describe('stepping', () => {
  it('goes to the neighbours and stops at the chart ends', () => {
    expect(neighbour(days, 1, -1, '2026-10-01T00:00')).toBe(0)
    expect(neighbour(days, 1, 1, '2026-10-01T00:00')).toBe(2)
    expect(neighbour(days, 0, -1, '2026-10-01T00:00')).toBe(-1)
    expect(neighbour(days, 2, 1, '2026-10-01T00:00')).toBe(-1)
  })
  it('passes over a point with nobody in it, and an address of one opens nothing', () => {
    const gap = [pt('2026-09-30T13:00'), { ...pt('2026-09-30T14:00'), visitors: 0 }, pt('2026-09-30T15:00')]
    expect(neighbour(gap, 2, -1, late)).toBe(0)
    expect(neighbour(gap, 0, 1, late)).toBe(2)
    expect(neighbour([gap[1], gap[2]], 1, -1, late)).toBe(-1)
    expect(indexOfMoment(gap, 'hour', '2026-09-30T14:00', late)).toBe(-1)
    expect(indexOfMoment(gap, 'hour', '2026-09-30T15:00', '2026-09-30T14:30')).toBe(-1)
  })
  it('never steps into the future', () => {
    expect(neighbour(hours, 1, 1, '2026-09-30T14:30')).toBe(-1)
    expect(neighbour(hours, 1, 1, '2026-09-30T15:00')).toBe(2)
  })
})

describe('the title', () => {
  it('writes the day as the axis does, an hour after it', () => {
    expect(titleOfMoment('day', '2026-09-30T00:00')).toBe('30 Sep')
    expect(titleOfMoment('hour', '2026-09-30T14:00')).toBe('30 Sep, 14:00')
  })
})
