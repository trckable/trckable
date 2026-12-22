import { describe, expect, it } from 'vitest'
import { againstOf, labelOf, linesOf, type Facts } from './momentPoint'

const base: Facts = { label: '15:00', people: 84, before: null, usual: null, signups: 0, money: 0, lead: 'people', leave: 0.4 }
const money = (m: number) => `$${m / 100}`

describe('the hover card lines', () => {
  it('says people alone when nothing else is above zero', () => {
    expect(linesOf(base, money)).toEqual({ lead: { kind: 'people', num: '84', text: '84 people' }, second: [] })
  })
  it('adds signed up and money only above zero', () => {
    expect(linesOf({ ...base, signups: 3, money: 4900 }, money).second.map((l) => l.text)).toEqual(['3 signed up', '$49 in sales'])
    expect(linesOf({ ...base, signups: 0, money: 0 }, money).second).toEqual([])
  })
  it('says nothing about money without a way to write it (a share link)', () => {
    expect(linesOf({ ...base, money: 4900 }, null).second).toEqual([])
  })
  it('leads with the number the page chose', () => {
    const l = linesOf({ ...base, lead: 'signups', signups: 3, money: 4900 }, money)
    expect([l.lead, ...l.second].map((x) => x.text)).toEqual(['3 signed up', '84 people', '$49 in sales'])
    expect(linesOf({ ...base, lead: 'money', money: 4900 }, money).lead.text).toBe('$49 in sales')
    expect(linesOf({ ...base, lead: 'leave' }, money).lead.text).toBe('40% saw one page only')
  })
  it('tells the same point before, else the usual, else nothing', () => {
    expect(againstOf({ ...base, before: { name: 'yesterday', was: 31, delta: 35 } })).toEqual({ text: 'yesterday 31', tag: { text: '+35%', up: true }, bar: { now: 1, then: 31 / 84 } })
    expect(againstOf({ ...base, before: { name: 'yesterday', was: 84, delta: 0 } })?.tag).toBeUndefined()
    expect(againstOf({ ...base, usual: { lo: 60, hi: 90 } })).toEqual({ text: 'usually 60 to 90' })
    expect(againstOf(base)).toBeNull()
  })
})

describe('the point names', () => {
  it('write the day first like the axis', () => {
    expect(labelOf('day', '2026-09-30T00:00', 30)).toBe('30 Sep')
    expect(labelOf('hour', '2026-09-30T15:00', 24)).toBe('15:00')
    expect(labelOf('hour', '2026-09-30T15:00', 72)).toBe('30 Sep 15:00')
  })
})
