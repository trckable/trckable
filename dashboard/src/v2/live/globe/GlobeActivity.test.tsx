// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { IDLE_MS, type Row } from '../../../features/live/model'
import { GlobeActivity, sinceOf } from './GlobeActivity'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const row = (i: number, o: Partial<Row> = {}): Row => ({ kind: 'pageview', ts: 100_000 - i * 1000, last: 100_000 - i * 1000, path: `/p${i}`, visitor: `v${i}`, key: `v${i}`, country: 'de', city: 'Berlin', ...o })

describe('the activity cards', () => {
  it('shows each person with where, when and what: a page as an arrow, a goal by name; newest first; a new card slides in', () => {
    const box = document.createElement('div')
    const root = createRoot(box)
    const pick = vi.fn()
    const rows = [row(1), row(2, { kind: 'goal', goal: 'signup', label: 'Signup' })]
    act(() => root.render(<GlobeActivity rows={rows} clock={115_000} active={null} onPick={pick} />))
    const cards = [...box.querySelectorAll('.gact .gac')]
    expect(cards).toHaveLength(2)
    expect(cards[0].textContent).toContain('Berlin')
    expect(cards[0].textContent).toContain('→ /p1')
    expect(cards[0].textContent).toContain('now')
    expect(cards[1].textContent).toContain('Signup')
    act(() => (cards[0] as HTMLElement).click())
    expect(pick).toHaveBeenCalledWith('v1')
    act(() => root.render(<GlobeActivity rows={[row(3, { ts: 114_000, last: 114_000 }), ...rows]} clock={115_000} active="v3" onPick={pick} />))
    const next = box.querySelectorAll('.gact .gac')
    expect(next).toHaveLength(3)
    expect(next[0].textContent).toContain('/p3')
    expect(next[0].className).toContain('arriving')
    expect(next[0].className).toContain(' on')
    act(() => root.unmount())
  })

  it('says "left /path" once the person has been idle for IDLE_MS, and the new page of someone who moves on', () => {
    const box = document.createElement('div')
    const root = createRoot(box)
    const a = row(1)
    act(() => root.render(<GlobeActivity rows={[a]} clock={101_000} active={null} onPick={() => {}} />))
    act(() => root.render(<GlobeActivity rows={[{ ...a, ts: 102_000, last: 102_000, path: '/next' }]} clock={103_000} active={null} onPick={() => {}} />))
    expect([...box.querySelectorAll('.gac-did')].map((e) => e.textContent)).toEqual(['→ /next', '→ /p1'])
    act(() => root.render(<GlobeActivity rows={[]} clock={102_000 + IDLE_MS} active={null} onPick={() => {}} />))
    const did = [...box.querySelectorAll('.gac-did')].map((e) => e.textContent)
    expect(did).toEqual(['left /next', '→ /next', '→ /p1'])
    expect(box.querySelector('.gac-did.gac-gone')).not.toBeNull()
    act(() => root.unmount())
  })

  it('keeps ten cards at most', () => {
    const box = document.createElement('div')
    const root = createRoot(box)
    act(() => root.render(<GlobeActivity rows={Array.from({ length: 14 }, (_, i) => row(i))} clock={101_000} active={null} onPick={() => {}} />))
    expect(box.querySelectorAll('.gac')).toHaveLength(10)
    act(() => root.unmount())
  })
})

describe('the new badge', () => {
  it('shows on a card of somebody first seen today, and only there', () => {
    const box = document.createElement('div')
    const root = createRoot(box)
    act(() => root.render(<GlobeActivity rows={[row(1, { new: true }), row(2)]} clock={101_000} active={null} onPick={() => {}} />))
    const cards = [...box.querySelectorAll('.gac')]
    expect(cards[0].querySelector('.gnew-badge')?.textContent).toBe('new')
    expect(cards[1].querySelector('.gnew-badge')).toBeNull()
    act(() => root.unmount())
  })
})

describe('how long ago', () => {
  it('is now under a minute, then minutes, then hours', () => {
    expect(sinceOf(59_000)).toBe('now')
    expect(sinceOf(3 * 60_000 + 5000)).toBe('3m')
    expect(sinceOf(2 * 3_600_000)).toBe('2h')
  })
})
