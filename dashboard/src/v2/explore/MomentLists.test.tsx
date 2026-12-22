// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import type { Report } from '../../lib/api'
import { MomentLists, type MomentState } from './MomentLists'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const draw = (of: MomentState) => {
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  act(() => root.render(<MomentLists of={of} money={(m) => String(m)} />))
  const out = { text: host.textContent ?? '', sections: host.querySelectorAll('section').length, busy: host.querySelectorAll('[aria-busy="true"]').length, alert: host.querySelectorAll('[role="alert"]').length }
  act(() => root.unmount())
  host.remove()
  return out
}

describe('the lists of a moment', () => {
  it('shows four lists loading', () => {
    expect(draw({ state: 'loading' })).toMatchObject({ sections: 4, busy: 1 })
  })
  it('shows a failure with a way to try again', () => {
    expect(draw({ state: 'error', retry: vi.fn() })).toMatchObject({ alert: 1, sections: 0 })
  })
  it('says nothing here in each list of an empty report', () => {
    const kpis = { visitors: 0, sessions: 0, pageviews: 0, bounce_rate: 0, avg_session_s: 0, views_per_session: 0, new_visitor_share: 0 }
    const report = { current: { kpis, series: [], dims: {}, goals: [] } } as unknown as Report
    const r = draw({ state: 'ready', report })
    expect(r.sections).toBe(4)
    expect(r.text.split('Nobody in this list.').length - 1).toBe(4)
  })
})
