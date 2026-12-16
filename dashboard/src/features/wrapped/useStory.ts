// The story's clock: which slide is on, how far into it, whether it is paused. Each slide lasts SLIDE_MS; the last
// one stays. Pure steps, so the dialog and the tests move it the same way.
import { useEffect, useReducer, useState } from 'react'

export const SLIDE_MS = 5000
export const TICK_MS = 100

export interface Story {
  /** The slide on. */
  i: number
  /** Milliseconds into it. */
  t: number
}

export type Move = { type: 'tick' } | { type: 'next' } | { type: 'prev' } | { type: 'go'; i: number }

export function step(s: Story, m: Move, count: number, ms: number = SLIDE_MS): Story {
  const last = count - 1
  switch (m.type) {
    case 'tick': {
      const t = s.t + TICK_MS
      if (t < ms) return { ...s, t }
      return s.i < last ? { i: s.i + 1, t: 0 } : { i: s.i, t: ms }
    }
    case 'next':
      return s.i < last ? { i: s.i + 1, t: 0 } : s
    case 'prev':
      return { i: Math.max(0, s.i - 1), t: 0 }
    case 'go':
      return { i: Math.min(last, Math.max(0, m.i)), t: 0 }
  }
}

/** The clock of a story of `count` slides. With reduced motion it never moves by itself: the person does. */
export function useStory(count: number, reduced: boolean) {
  const [s, move] = useReducer((cur: Story, m: Move) => step(cur, m, count), { i: 0, t: 0 })
  const [held, setHeld] = useState(false)
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden)
  useEffect(() => {
    const on = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  const running = !held && !hidden && !reduced
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => move({ type: 'tick' }), TICK_MS)
    return () => clearInterval(id)
  }, [running])
  return { ...s, paused: held, running, toggle: () => setHeld((h) => !h), next: () => move({ type: 'next' }), prev: () => move({ type: 'prev' }), go: (i: number) => move({ type: 'go', i }) }
}
