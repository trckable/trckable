import { describe, expect, it } from 'vitest'
import { seenWindow } from './googlePath'

describe('the days Google is read for', () => {
  it('reads Google for the last complete days as long as the period', () => {
    // Today 2026-11-23, a 7-day period ending today: Google's newest complete day is 11-20.
    expect(seenWindow({ from: '2026-11-17', to: '2026-11-23' }, '2026-11-23')).toEqual({ from: '2026-11-14', to: '2026-11-20' })
    // One day: the one day Google has.
    expect(seenWindow({ from: '2026-11-23', to: '2026-11-23' }, '2026-11-23')).toEqual({ from: '2026-11-20', to: '2026-11-20' })
  })

  it('keeps a finished period as it is', () => {
    expect(seenWindow({ from: '2026-10-01', to: '2026-10-31' }, '2026-11-23')).toEqual({ from: '2026-10-01', to: '2026-10-31' })
  })
})
