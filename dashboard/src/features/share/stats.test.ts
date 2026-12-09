import { describe, expect, it } from 'vitest'
import { DEFAULT_STYLE, cardUrl, type Look } from './card'
import { DEFAULT_STATS, canClear, cleanStats, setSlot, slotChoices, statChoices } from './stats'

const look: Look = { card: 'overview', shape: 'post', period: '30d', ...DEFAULT_STYLE }
const q = (l: Look, f?: 'png' | 'json' | 'thumb') => Object.fromEntries(new URL(cardUrl('s', l, f), 'http://x').searchParams)

describe('the small numbers of the picture', () => {
  it('go to the picture in the order picked', () => {
    expect(q({ ...look, stats: ['bounce', 'engaged', 'source'] }).stats).toBe('bounce,engaged,source')
    expect(q(look).stats).toBe(DEFAULT_STATS.join(','))
  })
  it('are not asked of a card that has none, nor of the post words', () => {
    expect(q({ ...look, card: 'toppage' })).not.toHaveProperty('stats')
    expect(q(look, 'json')).not.toHaveProperty('stats')
  })
  it('fill a slot, replace in place, add at the end, never past three', () => {
    expect(setSlot(['engaged'], 1, 'bounce')).toEqual(['engaged', 'bounce'])
    expect(setSlot(['engaged', 'bounce'], 0, 'source')).toEqual(['source', 'bounce'])
    expect(setSlot(['engaged', 'bounce', 'page'], 2, 'source')).toEqual(['engaged', 'bounce', 'source'])
    expect(setSlot(['engaged', 'bounce'], 0, 'bounce')).toEqual(['engaged', 'bounce'])
  })
  it('close a slot up with None, but never the last pick', () => {
    expect(setSlot(['engaged', 'bounce'], 0, null)).toEqual(['bounce'])
    expect(setSlot(['bounce'], 0, null)).toEqual(['bounce'])
    expect(canClear(['bounce'], 0)).toBe(false)
    expect(canClear(['engaged', 'bounce'], 2)).toBe(false)
  })
  it('hide in a slot what another slot has', () => {
    expect(slotChoices(['engaged', 'avgtime', 'country'], 1, false)).toContain('avgtime')
    expect(slotChoices(['engaged', 'avgtime', 'country'], 1, false)).not.toContain('engaged')
    expect(slotChoices(['engaged'], 1, false)).not.toContain('engaged')
  })
  it('offer revenue only when it is connected, and never the big number', () => {
    expect(statChoices(false)).not.toContain('revenue')
    expect(statChoices(true)).toContain('revenue')
    expect(statChoices(true)).not.toContain('visitors')
  })
  it('are read back cleaned: unknown, repeated and surplus dropped, none left the default', () => {
    expect(cleanStats(['page', 'nope', 'page', 'source', 'bounce', 'engaged'])).toEqual(['page', 'source', 'bounce'])
    expect(cleanStats(undefined)).toEqual(DEFAULT_STATS)
  })
})
