// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { firstData } from './ChartMarks'
import { HeroChart, type ChartIn, type ChartPoint } from './DayChart'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const point = (i: number, v: number): ChartPoint => ({ i, name: `${i}:00`, v, lo: 0, hi: 1, st: 'up', raw: v, was: null, delta: null })

const chart = (usual: ChartIn['usual']): ChartIn => ({
  points: [3, 5, 9, 12, 8].map((v, i) => point(i, v)),
  axis: [],
  span: 5,
  full: 5,
  live: false,
  elapsed: 0,
  band: true,
  usual,
  compare: null,
  noCompare: null,
  startsOn: null,
  learn: null,
  overall: '',
  unit: 'people',
  bucket: 'hour',
  downs: [],
  notes: [],
})

function lit(c: ChartIn): number {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  act(() => root.render(<HeroChart c={c} at={null} onAt={() => {}} />))
  const n = host.querySelectorAll('.chhot').length
  act(() => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
  return n
}

describe('the day chart while the usual is still being learned', () => {
  it('lights no stretch of the line when no bucket has a usual yet', () => {
    expect(lit(chart([null, null, null, null, null]))).toBe(0)
  })
  it('lights the buckets that rose above a usual that is there', () => {
    expect(lit(chart(Array<{ lo: number; hi: number }>(5).fill({ lo: 2, hi: 6 })))).toBeGreaterThan(0)
  })
})

describe('the hover of the day chart', () => {
  const draw = (c: ChartIn, at: number, clean?: Parameters<typeof HeroChart>[0]['clean']) => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)
    act(() => root.render(<HeroChart c={c} at={at} onAt={() => {}} clean={clean} />))
    const tip = host.querySelector('.chart-tip')?.textContent ?? null
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
    return tip
  }
  const none = { revenue: false, payments: false, usual: false, notes: false, dates: ['2026-09-30T00:00', '2026-09-30T01:00', '2026-09-30T02:00', '2026-09-30T03:00', '2026-09-30T04:00'] }

  it('keeps the old one line for every chart without a card (Live, the Briefing)', () => {
    expect(draw(chart([null, null, null, null, null]), 2)).toBe('2:00 · 9 people')
    expect(draw(chart([null, null, null, null, null]), 2, none)).toBe('2:00 · 9 people')
  })
  it('says what the page wrote when the clean chart is given a card', () => {
    expect(draw(chart([null, null, null, null, null]), 2, { ...none, card: (i) => `card ${i}` })).toBe('card 2')
  })
})

describe('a finger on the clean chart', () => {
  it('reads the point it touched and keeps it after the finger lifts', () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)
    const seen: (number | null)[] = []
    const clean = { revenue: false, payments: false, usual: false, notes: false, dates: ['a', 'b', 'c', 'd', 'e'].map((x) => `2026-09-30T0${x.charCodeAt(0) - 97}:00`) }
    act(() => root.render(<HeroChart c={chart([null, null, null, null, null])} at={null} onAt={(i) => seen.push(i)} clean={clean} />))
    const svg = host.querySelector('svg') as SVGSVGElement
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 900, height: 260, right: 900, bottom: 260, x: 0, y: 0, toJSON: () => '' })
    const fire = (type: string, clientX = 450) => {
      const e = new MouseEvent(type, { bubbles: true, clientX, clientY: 100 })
      Object.defineProperty(e, 'pointerType', { value: 'touch' })
      act(() => { svg.dispatchEvent(e) })
    }
    fire('pointerdown')
    fire('pointerleave')
    fire('pointerdown', 899)
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
    expect(seen).toHaveLength(2)
    expect(seen[0]).not.toBeNull()
    expect(seen[1]).toBe(4) // just past the end of the line: still the last point
  })
})

describe('where a daily line begins', () => {
  const sales = [0, 0, 0, 0, 110, 0]
  it('starts with the first visitors, so a day without a sale is a 0', () => {
    expect(firstData('day', sales, [30, 28, 31, 25, 40, 22])).toBe(0)
    expect(firstData('day', sales, [0, 0, 31, 25, 40, 22])).toBe(2)
  })
  it('never hides a sale made before anybody was counted', () => {
    expect(firstData('day', sales, [0, 0, 0, 0, 0, 22])).toBe(4)
  })
  it('draws the money line from there', () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    const c = { ...chart([null, null, null, null, null]), bucket: 'day', points: [0, 0, 0, 0, 110].map((v, i) => point(i, v)) } as ChartIn
    const clean = { revenue: false, payments: false, usual: false, notes: false, dates: [1, 2, 3, 4, 5].map((d) => `2026-12-0${d}T00:00`) }
    const curves = (people?: number[]) => {
      const host = document.createElement('div')
      const root = createRoot(host)
      act(() => root.render(<HeroChart c={c} at={null} onAt={() => {}} clean={{ ...clean, people }} />))
      const n = host.querySelector('path[stroke="var(--mk-lime)"]')?.getAttribute('d')?.match(/C/g)?.length ?? 0
      act(() => root.unmount())
      return n
    }
    expect(curves(undefined)).toBe(0)
    expect(curves([9, 9, 9, 9, 9])).toBe(4)
    vi.unstubAllGlobals()
  })
  it('writes $0 once when nothing was sold', () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    const c = { ...chart([null, null, null]), bucket: 'day', points: [0, 0, 0].map((v, i) => point(i, v)) } as ChartIn
    const clean = { revenue: false, payments: false, usual: false, notes: false, axis: (n: number) => `$${Math.round(n / 100)}`, people: [9, 9, 9], dates: [1, 2, 3].map((d) => `2026-12-0${d}T00:00`) }
    const host = document.createElement('div')
    const root = createRoot(host)
    act(() => root.render(<HeroChart c={c} at={null} onAt={() => {}} clean={clean} />))
    expect([...host.querySelectorAll('text')].filter((t) => t.textContent === '$0')).toHaveLength(1)
    act(() => root.unmount())
    vi.unstubAllGlobals()
  })
})
