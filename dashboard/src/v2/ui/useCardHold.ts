// The chart's hover card can be reached and clicked. A sweep over the chart reads every point at once; after a short rest on
// a point its card stays put while the pointer heads for it, and for as long as the pointer is on it.
import { useEffect, useRef, useState, type RefObject } from 'react'

/** How long the pointer rests on a point before its card waits for it. */
export const REST_MS = 120
/** How long the card waits for a pointer on its way, or one that has just left it. */
export const WAIT_MS = 400

type Spot = { x: number; y: number }

/** How far a spot is from a box: 0 inside it. */
export function gap(p: Spot, r: { left: number; right: number; top: number; bottom: number }): number {
  return Math.hypot(Math.max(r.left - p.x, 0, p.x - r.right), Math.max(r.top - p.y, 0, p.y - r.bottom))
}

export function useCardHold(card: RefObject<HTMLElement | null>, at: number | null, onAt: (i: number | null) => void) {
  const [held, setHeld] = useState(false)
  const rest = useRef(0)
  const wait = useRef(0)
  const next = useRef<number | null>(null)
  const last = useRef<Spot | null>(null)
  useEffect(() => () => {
    clearTimeout(rest.current)
    clearTimeout(wait.current)
  }, [])
  const stop = () => {
    clearTimeout(wait.current)
    wait.current = 0
  }
  /** Reads a point now (or none) and starts its rest. */
  const read = (i: number | null) => {
    stop()
    clearTimeout(rest.current)
    setHeld(false)
    if (i !== at) onAt(i)
    if (i !== null) rest.current = window.setTimeout(() => setHeld(true), REST_MS)
  }
  /** Reads it only if the pointer has not come to the card by then. */
  const later = (i: number | null) => {
    next.current = i
    wait.current ||= window.setTimeout(() => read(next.current), WAIT_MS)
  }
  return {
    held,
    read,
    move(i: number | null, p: Spot) {
      const from = last.current
      last.current = p
      if (i === at) {
        stop()
        return
      }
      const r = held ? card.current?.getBoundingClientRect() : undefined
      if (r && from && gap(p, r) < gap(from, r)) later(i)
      else read(i)
    },
    leave: () => (held ? later(null) : read(null)),
    enter: stop,
  }
}
