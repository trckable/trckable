// @vitest-environment happy-dom
// Google's searches in the details window: their own view, a search over both lists, and a body that cannot be drawn
// leaves the window (and its close button) standing.
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { XCtx } from './ctx'
import type { DataCtx } from './data/useExplore'
import type { Search } from './types'

const row = (name: string) => ({ name, clicks: 5, impr: 50, ctr: 0.1, pos: 3 })
const google: Search = { on: true, enough: true, kcs: [], queries: [row('advent calendar'), row('party dates')], pages: [row('/december')], days: [], seen: 100, clicked: 10, window: '14–20 Dec' }

vi.mock('./data/useExplore', () => ({ useTab: () => ({ state: 'ok', data: google }) }))
vi.mock('./views/SearchChart', () => ({ SearchChart: () => null }))

import { kitCopy } from '../../charts/copy'
import { Card } from './Card'
import { DetailsShell } from './DetailsWindow'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const x = { site: { id: 's1', domain: 'site.com' }, view: {}, query: {}, filters: [], limit: 12, sdim: 'q', setSdim: vi.fn(), showAll: vi.fn() } as unknown as XCtx
let root: Root
let host: HTMLDivElement
const show = (ui: ReactNode) => act(() => root.render(ui))
const card = (q: string, sdim = 'q') => <Card tab="search" x={{ ...x, sdim } as XCtx} c={{} as DataCtx} open q={q} first={25} plain />

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.restoreAllMocks()
})

describe("Google's window", () => {
  it('lists the searches', () => {
    show(card(''))
    expect(host.textContent).toContain('advent calendar')
    expect(host.textContent).toContain('party dates')
  })

  it('finds a search, and a page', () => {
    show(card('Advent'))
    expect(host.textContent).toContain('advent calendar')
    expect(host.textContent).not.toContain('party dates')
    show(card('december', 'p'))
    expect(host.textContent).toContain('/december')
  })
})

describe('a window whose table cannot be drawn', () => {
  it('says so inside the window, which stays', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const Broken = (): ReactNode => {
      throw new Error('bad table')
    }
    show(<DetailsShell title="Keyword" onClose={() => undefined}><Broken /></DetailsShell>)
    const win = document.querySelector('.modal.xdw')
    expect(win?.textContent).toContain('Keyword')
    expect(win?.textContent).toContain(kitCopy.failed)
  })
})
