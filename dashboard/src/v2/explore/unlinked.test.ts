import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Report } from '../../lib/api'
import { setRole } from '../../lib/me'
import type { XCtx } from './ctx'
import { unlinkedOf, unlinkedWords } from './unlinked'

const report = (money: object | undefined, dims: Record<string, unknown[] | null> = {}) => ({ current: { money, revenue_dims: dims } }) as unknown as Report
const connect = vi.fn()
const x = { connect } as unknown as XCtx
afterEach(() => setRole('owner'))

describe('payments no visit is known for', () => {
  it('counts them only when none is linked', () => {
    expect(unlinkedOf(report({ payments: 4, revenue: 65619, unattributed: 65619 }))).toBe(4)
    expect(unlinkedOf(report({ payments: 3, revenue: 1797, unattributed: 599 }))).toBe(0)
    expect(unlinkedOf(report({ payments: 0, revenue: 0, unattributed: 0 }))).toBe(0)
    expect(unlinkedOf(report(undefined))).toBe(0)
    expect(unlinkedOf(null)).toBe(0)
  })

  it('a linked payment that was refunded in full is still linked', () => {
    expect(unlinkedOf(report({ payments: 1, revenue: 0, unattributed: 0 }, { channel: [{ value: 'Search', visitors: 0, revenue: 0 }] }))).toBe(0)
  })

  it('says how many, and offers the setup to who may change it', () => {
    setRole('owner')
    const w = unlinkedWords(report({ payments: 1, revenue: 5, unattributed: 5 }), x)
    expect(w?.title).toBe('1 payment, none linked to a visit')
    w?.action?.run()
    expect(connect).toHaveBeenCalledWith('rev')
    setRole('viewer')
    expect(unlinkedWords(report({ payments: 2, revenue: 5, unattributed: 5 }), x)).toMatchObject({ title: '2 payments, none linked to a visit', hint: '', action: null })
  })
})
