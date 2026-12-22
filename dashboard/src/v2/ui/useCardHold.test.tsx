// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { gap, REST_MS, useCardHold, WAIT_MS } from './useCardHold'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// The card stands right of the pointer: 100 to 200 across, 0 to 80 down.
const edges = { left: 100, right: 200, top: 0, bottom: 80 }
const card = { current: { getBoundingClientRect: () => edges } as unknown as HTMLElement }
let hold: ReturnType<typeof useCardHold>
let at: number | null = null
function Probe({ out }: { out: (h: typeof hold, i: number | null) => void }) {
  const [i, setI] = useState<number | null>(null)
  out(useCardHold(card, i, setI), i)
  return null
}
const out = (h: typeof hold, i: number | null) => {
  hold = h
  at = i
}
let root: ReturnType<typeof createRoot>
const move = (i: number | null, x: number) => act(() => hold.move(i, { x, y: 40 }))
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

describe('the hover card waits for the pointer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    root = createRoot(document.createElement('div'))
    act(() => root.render(<Probe out={out} />))
  })
  afterEach(() => {
    act(() => root.unmount())
    vi.useRealTimers()
  })

  it('reads every point of a sweep at once', () => {
    for (const i of [1, 2, 3]) {
      move(i, i * 10)
      expect(at).toBe(i)
    }
  })
  it('after a rest stays on its point while the pointer heads for the card, and as long as it is on it', () => {
    move(1, 50)
    pass(REST_MS)
    move(2, 80)
    expect(at).toBe(1)
    act(() => hold.leave())
    act(() => hold.enter())
    pass(WAIT_MS * 5)
    expect(at).toBe(1)
    act(() => hold.leave())
    pass(WAIT_MS)
    expect(at).toBeNull()
  })
  it('a pointer that stops short of the card gets its own point, one that turns away gets it at once', () => {
    move(1, 50)
    pass(REST_MS)
    move(2, 80)
    pass(WAIT_MS)
    expect(at).toBe(2)
    pass(REST_MS)
    move(1, 50)
    expect(at).toBe(1)
  })
  it('measures from the edge of the card', () => {
    expect(gap({ x: 97, y: 84 }, edges)).toBe(5)
    expect(gap({ x: 150, y: 40 }, edges)).toBe(0)
  })
})
