// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Customer } from '../../features/extras/extrasApi'
import type { XCtx } from './ctx'
import { CustomersTab } from './CustomersTab'
import { Rows } from './OneBits'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const asked = vi.fn()
vi.mock('../../features/extras/extrasApi', () => ({ extrasApi: { customers: (...a: unknown[]): unknown => asked(...a) } }))
vi.mock('./views/hosted/CustomerSheet', () => ({ default: ({ c, onClose }: { c: Customer; onClose: () => void }) => <div role="dialog" aria-label="Customer">{`sheet of ${c.id}`}<button type="button" onClick={onClose}>{'close'}</button></div> }))

const buyer = (id: string, name: string, spent: number): Customer => ({ id, spent, orders: 1, name, known: true, first_seen: '2026-10-01T10:00:00Z', last_order: '2026-10-02T10:00:00Z' })
const LONG = 'A very long customer name that would never fit on one row of the card, ever'
const x = { site: { id: 's1' }, query: { from: '2026-10-01', to: '2026-10-07', filters: [] }, filters: [], money: (m: number) => `$${m / 100}`, pick: vi.fn() } as unknown as XCtx

async function mount() {
  const box = document.createElement('div')
  const root = createRoot(box)
  act(() => root.render(<CustomersTab x={x} />))
  await act(() => Promise.resolve())
  return { box, root }
}

beforeEach(() => {
  asked.mockReset()
  vi.mocked(x.pick).mockReset()
})

describe('the Customers tab', () => {
  it('asks once for five, shows them by what they paid, and a long name ends in an ellipsis with the full name in the title', async () => {
    asked.mockResolvedValue({ customers: [buyer('a', LONG, 90_000), buyer('b', 'Bea Example', 30_000)], total: 2, currency: 'USD' })
    const { box, root } = await mount()
    expect(asked).toHaveBeenCalledTimes(1)
    expect(asked.mock.calls[0][0]).toBe('s1')
    expect(asked.mock.calls[0][2]).toBe(0)
    expect(asked.mock.calls[0][3]).toBe(5)
    const rows = [...box.querySelectorAll<HTMLElement>('.xop-row')]
    expect(rows.map((r) => r.querySelector('.mk-n')?.textContent)).toEqual(['$900', '$300'])
    expect(rows[0].getAttribute('title')).toBe(LONG)
    act(() => root.unmount())
  })

  it('opens the customer on a tap, never filters the page, and closing returns to the rows', async () => {
    asked.mockResolvedValue({ customers: [buyer('a', 'Ada Example', 90_000)], total: 1, currency: 'USD' })
    const { box, root } = await mount()
    act(() => box.querySelector<HTMLElement>('.xop-row')?.click())
    await act(() => Promise.resolve())
    expect(box.textContent).toContain('sheet of a')
    expect(x.pick).not.toHaveBeenCalled()
    act(() => [...box.querySelectorAll('button')].find((b) => b.textContent === 'close')?.click())
    expect(box.textContent).not.toContain('sheet of a')
    act(() => root.unmount())
  })

  it('says so when nobody has paid, and when the list cannot be read', async () => {
    asked.mockResolvedValue({ customers: [], total: 0, currency: 'USD' })
    const a = await mount()
    expect(a.box.textContent).toContain('No customers in this period')
    act(() => a.root.unmount())
    asked.mockRejectedValue(new Error('down'))
    const b = await mount()
    expect(b.box.textContent).toContain('Payments could not be loaded')
    act(() => b.root.unmount())
  })
})

describe('the Money rows', () => {
  it('wear their source mark like the Referrer rows', () => {
    const box = document.createElement('div')
    const root = createRoot(box)
    const row = { key: 'github.com', name: 'github.com', bar: 1, shown: '$9', pick: { dim: 'referrer', value: 'github.com' }, row: { val: 'github.com', name: 'github.com', v: 900, c: 0, st: '' as const } }
    act(() => root.render(<Rows rows={[row]} tab="earners" x={x} />))
    expect(box.querySelector('.mk-bar svg.xrowico')).not.toBeNull()
    act(() => root.unmount())
  })
})
