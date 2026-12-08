// @vitest-environment happy-dom
import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { more } from '../../lib/apiMore'
import { dropOldReadCopy, forgetRead, syncRead, useReadSet } from './readState'

beforeEach(() => forgetRead())
afterEach(() => vi.restoreAllMocks())

describe('read state', () => {
  it('takes the account\'s ids and the time it marked everything read up to', async () => {
    vi.spyOn(more, 'bellRead').mockResolvedValue({ read: ['x', 'y'], upto: 500 })
    const all = await syncRead()
    expect([...(all?.ids ?? [])].sort()).toEqual(['x', 'y'])
    expect(all?.upto).toBe(500)
  })

  it('reads a server that has no time as never having marked all', async () => {
    vi.spyOn(more, 'bellRead').mockResolvedValue({ read: ['x'] })
    expect((await syncRead())?.upto).toBe(0)
  })

  it('is null when the server cannot be reached', async () => {
    vi.spyOn(more, 'bellRead').mockRejectedValue(new Error('offline'))
    expect(await syncRead()).toBeNull()
  })
})

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function mount() {
  const out: { current: ReturnType<typeof useReadSet> | null } = { current: null }
  const Probe = () => {
    out.current = useReadSet(true, 0)
    return null
  }
  const host = document.createElement('div')
  const root = createRoot(host)
  act(() => root.render(<StrictMode><Probe /></StrictMode>))
  return { out, stop: () => act(() => root.unmount()) }
}

describe('the old local copy', () => {
  afterEach(() => localStorage.clear())

  it('is taken away at startup, and nothing else is', () => {
    localStorage.setItem('trckable:bell:read', '["a"]')
    localStorage.setItem('trckable:bell:feed', '{}')
    dropOldReadCopy()
    expect(localStorage.getItem('trckable:bell:read')).toBeNull()
    expect(localStorage.getItem('trckable:bell:feed')).toBe('{}')
  })
})

describe('the read set a bell shows', () => {
  afterEach(() => localStorage.clear())

  it('keeps what was read while the server was still answering, and tells the server once', async () => {
    let answer: (v: { read: string[] }) => void = () => undefined
    vi.spyOn(more, 'bellRead').mockReturnValue(new Promise((r) => (answer = r)))
    const post = vi.spyOn(more, 'markBellRead').mockResolvedValue({ read: [] })
    const { out, stop } = mount()
    await act(() => new Promise((r) => setTimeout(r, 5)))
    act(() => out.current?.mark(['x']))
    expect(out.current?.read.has('x')).toBe(true)
    answer({ read: ['y'] })
    await act(() => Promise.resolve())
    expect(out.current?.read.has('x')).toBe(true)
    expect(out.current?.read.has('y')).toBe(true)
    expect(post.mock.calls.filter((c) => c[0].includes('x'))).toHaveLength(1)
    stop()
  })

  it('tells the server again at the next read when it did not take a mark, and the row stays read meanwhile', async () => {
    vi.spyOn(more, 'bellRead').mockResolvedValue({ read: [] })
    const post = vi.spyOn(more, 'markBellRead').mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ read: [] })
    const { out, stop } = mount()
    await act(() => new Promise((r) => setTimeout(r, 5)))
    act(() => out.current?.mark(['x']))
    await act(() => Promise.resolve())
    expect(out.current?.read.has('x')).toBe(true)
    expect(post).toHaveBeenCalledTimes(1)
    act(() => out.current?.sync())
    expect(post).toHaveBeenCalledTimes(2)
    expect(post.mock.calls[1][0]).toEqual(['x'])
    act(() => out.current?.sync())
    expect(post).toHaveBeenCalledTimes(2)
    stop()
  })

  it('keeps nothing in this browser', async () => {
    vi.spyOn(more, 'bellRead').mockResolvedValue({ read: [], upto: 0 })
    vi.spyOn(more, 'markBellRead').mockResolvedValue({ read: [] })
    vi.spyOn(more, 'markAllBellRead').mockResolvedValue({ upto: 900 })
    const { out, stop } = mount()
    await act(() => Promise.resolve())
    act(() => out.current?.mark(['a']))
    await act(() => out.current?.markAll(['a', 'b']) ?? Promise.resolve(true))
    expect(localStorage.length).toBe(0)
    stop()
  })

  it('marks all with one request whatever the number of rows, reads them at once and takes the server\'s time', async () => {
    vi.spyOn(more, 'bellRead').mockResolvedValue({ read: [], upto: 0 })
    const posts = vi.spyOn(more, 'markBellRead').mockResolvedValue({ read: [] })
    let answer: (v: { upto: number }) => void = () => undefined
    const all = vi.spyOn(more, 'markAllBellRead').mockReturnValue(new Promise((r) => (answer = r)))
    const { out, stop } = mount()
    await act(() => Promise.resolve())
    const ids = Array.from({ length: 250 }, (_, i) => `n:${i}`)
    let done: Promise<boolean> = Promise.resolve(false)
    act(() => {
      done = out.current?.markAll(ids) ?? done
    })
    expect(out.current?.read.size).toBe(250)
    expect(all).toHaveBeenCalledTimes(1)
    expect(posts).not.toHaveBeenCalled()
    answer({ upto: 1234 })
    await act(async () => {
      await done
    })
    expect(await done).toBe(true)
    expect(out.current?.upto).toBe(1234)
    expect(out.current?.read.size).toBe(250)
    stop()
  })

  it('puts the rows back to unread when the server does not take mark all, keeping what was marked meanwhile', async () => {
    vi.spyOn(more, 'bellRead').mockResolvedValue({ read: ['old'], upto: 100 })
    vi.spyOn(more, 'markBellRead').mockResolvedValue({ read: [] })
    let fail: (e: Error) => void = () => undefined
    vi.spyOn(more, 'markAllBellRead').mockReturnValue(new Promise((_, r) => (fail = r)))
    const { out, stop } = mount()
    await act(() => new Promise((r) => setTimeout(r, 5)))
    expect(out.current?.read.has('old')).toBe(true)
    let done: Promise<boolean> = Promise.resolve(true)
    act(() => {
      done = out.current?.markAll(['old', 'a', 'b']) ?? done
    })
    expect(out.current?.read.has('a')).toBe(true)
    act(() => out.current?.mark(['c']))
    fail(new Error('offline'))
    await act(async () => {
      await done
    })
    expect(await done).toBe(false)
    expect(out.current?.read.has('a')).toBe(false)
    expect(out.current?.read.has('b')).toBe(false)
    expect(out.current?.read.has('old')).toBe(true)
    expect(out.current?.read.has('c')).toBe(true)
    expect(out.current?.upto).toBe(100)
    stop()
  })

  it('keeps what the server confirmed meanwhile when mark all is not taken, and tells what it confirmed', async () => {
    let answer: (v: { read: string[]; upto: number }) => void = () => undefined
    vi.spyOn(more, 'bellRead').mockReturnValue(new Promise((r) => (answer = r)))
    vi.spyOn(more, 'markBellRead').mockResolvedValue({ read: [] })
    let fail: (e: Error) => void = () => undefined
    vi.spyOn(more, 'markAllBellRead').mockReturnValue(new Promise((_, r) => (fail = r)))
    const saved = vi.fn()
    const out: { current: ReturnType<typeof useReadSet> | null } = { current: null }
    const Probe = () => {
      out.current = useReadSet(true, 0, saved)
      return null
    }
    const root = createRoot(document.createElement('div'))
    act(() => root.render(<Probe />))
    await act(() => new Promise((r) => setTimeout(r, 5)))
    let done: Promise<boolean> = Promise.resolve(true)
    act(() => {
      done = out.current?.markAll(['a', 'b']) ?? done
    })
    // The account's list says 'a' is read while the mark is in flight.
    answer({ read: ['a'], upto: 0 })
    await act(() => Promise.resolve())
    fail(new Error('offline'))
    await act(async () => {
      await done
    })
    expect(await done).toBe(false)
    expect(out.current?.read.has('a')).toBe(true)
    expect(out.current?.read.has('b')).toBe(false)
    expect(saved).toHaveBeenCalledWith(new Set(['a']))
    act(() => root.unmount())
  })

  it('does not let a read that was on its way when a mark was made take the mark back', async () => {
    let answer: (v: { read: string[]; upto: number }) => void = () => undefined
    vi.spyOn(more, 'bellRead').mockReturnValue(new Promise((r) => (answer = r)))
    vi.spyOn(more, 'markAllBellRead').mockResolvedValue({ upto: 900 })
    const { out, stop } = mount()
    await act(() => new Promise((r) => setTimeout(r, 5)))
    await act(async () => {
      await out.current?.markAll(['a'])
    })
    answer({ read: [], upto: 0 })
    await act(() => Promise.resolve())
    expect(out.current?.read.has('a')).toBe(true)
    expect(out.current?.upto).toBe(900)
    stop()
  })

  it('starts a bell that mounts again in the same page with what the page knows, with no local copy', async () => {
    vi.spyOn(more, 'bellRead').mockResolvedValue({ read: [], upto: 0 })
    vi.spyOn(more, 'markBellRead').mockResolvedValue({ read: [] })
    vi.spyOn(more, 'markAllBellRead').mockResolvedValue({ upto: 900 })
    const first = mount()
    await act(() => new Promise((r) => setTimeout(r, 5)))
    await act(async () => {
      await first.out.current?.markAll(['a', 'b'])
    })
    first.stop()
    const again = mount()
    expect(again.out.current?.read.has('a')).toBe(true)
    expect(again.out.current?.upto).toBe(900)
    expect(localStorage.length).toBe(0)
    again.stop()
  })
})
