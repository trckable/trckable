import { describe, expect, it } from 'vitest'
import { DEFAULT_STYLE, cardUrl, type Look } from './card'
import { DEFAULT_STATS, cleanStats, statChoices, toggleStat } from './stats'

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
  it('add at the end, come off when tapped again, never past three, never to none', () => {
    expect(toggleStat(['engaged'], 'bounce')).toEqual(['engaged', 'bounce'])
    expect(toggleStat(['engaged', 'bounce'], 'engaged')).toEqual(['bounce'])
    expect(toggleStat(['bounce'], 'bounce')).toEqual(['bounce'])
    expect(toggleStat(['engaged', 'bounce', 'page'], 'source')).toEqual(['engaged', 'bounce', 'page'])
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
