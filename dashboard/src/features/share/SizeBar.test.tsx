// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SizeBar } from './SizeBar'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root
let host: HTMLDivElement
const today = '2026-12-16'
const first = '2026-11-20'
const onSize = vi.fn()
const onPeriod = vi.fn()
const onRange = vi.fn()

beforeEach(() => {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  onSize.mockClear()
  onPeriod.mockClear()
  onRange.mockClear()
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

const show = (look: { period: '30d' | 'custom'; from?: string; to?: string } = { period: '30d' }) =>
  act(() => root.render(<SizeBar place="linkedin" size={0} card="overview" look={look} today={today} first={first} onSize={onSize} onPeriod={onPeriod} onRange={onRange} />))
const click = (el: Element | null) => {
  act(() => {
    ;(el as HTMLElement).click()
  })
}
const trigger = (name: string) => host.querySelector<HTMLElement>(`button[aria-label^="${name}"]`)
const day = (d: string) => document.querySelector<HTMLButtonElement>(`[data-day="${d}"]`)

describe('the period and size menus', () => {
  it('shows the period and the size as two buttons, and no chips', () => {
    show()
    expect(trigger('Period')?.textContent).toBe('Last 30 days')
    expect(trigger('Size')?.textContent).toBe('Post')
    expect(host.querySelector('.sd-chip')).toBeNull()
  })

  it('names a custom period by its two days', () => {
    show({ period: 'custom', from: '2026-11-25', to: '2026-12-10' })
    expect(trigger('Period')?.textContent).toBe('Nov 25 – Dec 10, 2026')
  })

  it('sets the period when a preset is picked', () => {
    show()
    click(trigger('Period'))
    click([...document.querySelectorAll('[role=menuitemradio]')].find((b) => b.textContent === '12 months') ?? null)
    expect(onPeriod).toHaveBeenCalledWith('12mo')
  })

  it('sets the range from two days picked in turn, in either order', () => {
    show()
    click(trigger('Period'))
    click([...document.querySelectorAll('[role=menuitemradio]')].find((b) => b.textContent === 'Custom range') ?? null)
    click(day('2026-12-10'))
    click(day('2026-12-03'))
    expect(onRange).toHaveBeenCalledWith('2026-12-03', '2026-12-10')
  })

  it('does not offer a day after today or before the first data', () => {
    show({ period: 'custom', from: '2026-11-25', to: '2026-12-10' })
    click(trigger('Period'))
    expect(day('2026-12-17')?.disabled).toBe(true)
    expect(day('2026-12-16')?.disabled).toBe(false)
    click(document.querySelector('.mn.prev'))
    expect(day('2026-11-19')?.disabled).toBe(true)
    expect(day('2026-11-20')?.disabled).toBe(false)
  })

  it('switches the size from the size menu, with the pixels beside each', () => {
    show()
    click(trigger('Size'))
    const items = [...document.querySelectorAll('[role=menuitemradio]')]
    expect(items.map((b) => b.textContent)).toEqual(['Post1200×627', 'Square1080×1080'])
    click(items[1])
    expect(onSize).toHaveBeenCalledWith(1)
  })
})
