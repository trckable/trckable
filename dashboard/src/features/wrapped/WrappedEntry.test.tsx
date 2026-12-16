// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Site } from '../../lib/api'
import { year } from './fixture'

const read = vi.hoisted(() => vi.fn())
vi.mock('./types', async (orig) => ({ ...(await orig<typeof import('./types')>()), readWrapped: read }))
vi.mock('./Wrapped', () => ({ default: () => null }))

import { WrappedEntry } from './WrappedEntry'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const site = { id: 's1', domain: 'example.com' } as Site
let root: Root
let host: HTMLDivElement

const show = async (now: Date) => {
  act(() => {
    root.render(<WrappedEntry site={site} now={now} />)
  })
  await act(async () => {
    await Promise.resolve()
  })
}
const chip = () => host.querySelector('.wr-chip')

beforeEach(() => {
  localStorage.clear()
  read.mockReset()
  read.mockResolvedValue(year)
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

describe('the Wrapped entry', () => {
  it('shows in December and in January, and in no other month', async () => {
    await show(new Date(2026, 11, 16))
    expect(chip()?.textContent).toBe('Your 2026 Wrapped')
    await show(new Date(2027, 0, 8))
    expect(chip()?.textContent).toBe('Your 2026 Wrapped')
    for (const month of [1, 5, 10]) {
      read.mockClear()
      await show(new Date(2026, month, 10))
      expect(chip()).toBeNull()
      expect(read).not.toHaveBeenCalled() // outside the season nothing is asked of the server
    }
  })

  it('stays away for a site with less than two weeks of the year', async () => {
    read.mockResolvedValue({ ...year, available: false })
    await show(new Date(2026, 11, 16))
    expect(chip()).toBeNull()
  })

  it('goes away when dismissed, and stays away for that site and year', async () => {
    await show(new Date(2026, 11, 16))
    act(() => host.querySelector<HTMLButtonElement>('.wr-chip-x')?.click())
    expect(chip()).toBeNull()
    act(() => root.unmount())
    root = createRoot(host)
    await show(new Date(2026, 11, 20))
    expect(chip()).toBeNull()
    // The year after is a new Wrapped.
    await show(new Date(2027, 11, 3))
    expect(chip()?.textContent).toBe('Your 2027 Wrapped')
  })
})
