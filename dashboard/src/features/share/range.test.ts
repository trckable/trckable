import { describe, expect, it } from 'vitest'
import { openRange } from './range'

const today = '2026-11-23'
const first = '2025-02-04'

describe('the days a custom period opens on', () => {
  it('opens on the last 30 days, or since the first data when the site is younger', () => {
    expect(openRange(today, first)).toEqual({ from: '2026-10-25', to: today })
    expect(openRange(today, '2026-11-10')).toEqual({ from: '2026-11-10', to: today })
  })
})
