// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Site } from '../../lib/api'
import { setEmail } from '../../lib/me'
import { more } from '../../lib/apiMore'
import { Bell } from './Bell'
import { copy } from './copy'
import { loadFeed, saveFeed, type FeedRow } from './feed'
import { forgetRead } from './readState'
import { V2ExtrasContext, type V2Extras } from '../slots'
import { useNotices } from './useNotices'

const toast = vi.hoisted(() => vi.fn())
vi.mock('../../components/Toast', () => ({ toast }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const sites = [{ id: 's1', domain: 'a.com' }] as Site[]
const now = Math.floor(Date.now() / 1000)
const many = (n: number, read = false): FeedRow[] => Array.from({ length: n }, (_, i) => ({ id: `down:i${i}`, kind: 'down', site: 's1', domain: 'a.com', at: now - 100 - i * 60, ended: now - 40 - i * 60, read }))

function Harness() {
  return <Bell site={sites[0]} notices={useNotices(sites)} />
}

function mount() {
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  act(() => root.render(<Harness />))
  return { host, stop: () => act(() => root.unmount()) }
}

const badge = () => document.querySelector('#bellDot')?.textContent ?? '0'
const open = () => act(() => document.querySelector<HTMLButtonElement>('#bellBtn')?.click())
const markAll = () => act(() => document.querySelector<HTMLButtonElement>('.nftools .lk3')?.click())
const flush = () => act(() => new Promise((r) => setTimeout(r, 20)))

let who = 0
beforeEach(() => {
  who++
  setEmail(`u${who}@x.com`)
  forgetRead()
  toast.mockReset()
  vi.spyOn(more, 'bellRead').mockResolvedValue({ read: [], upto: 0 })
})

afterEach(() => {
  setEmail()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
  localStorage.clear()
})

describe('Mark all read', () => {
  it('with more than 100 rows is one request for all, sends no ids, and the badge goes to 0', async () => {
    saveFeed(`|u${who}@x.com`, many(150))
    vi.spyOn(more, 'notifications').mockReturnValue(new Promise(() => undefined))
    const all = vi.spyOn(more, 'markAllBellRead').mockResolvedValue({ upto: now })
    const ids = vi.spyOn(more, 'markBellRead').mockResolvedValue({ read: [] })
    const m = mount()
    await flush()
    expect(badge()).not.toBe('0')
    open()
    markAll()
    await flush()
    expect(all).toHaveBeenCalledTimes(1)
    expect(ids).not.toHaveBeenCalled()
    expect(badge()).toBe('0')
    expect(toast).not.toHaveBeenCalled()
    m.stop()
  })

  it('goes back to unread and says so when the server does not take it', async () => {
    saveFeed(`|u${who}@x.com`, many(150))
    vi.spyOn(more, 'notifications').mockReturnValue(new Promise(() => undefined))
    vi.spyOn(more, 'markAllBellRead').mockRejectedValue(new Error('offline'))
    const m = mount()
    await flush()
    const before = badge()
    open()
    markAll()
    await flush()
    expect(badge()).toBe(before)
    expect(toast).toHaveBeenCalledWith(copy.markAllFailed, 'error')
    m.stop()
  })

  it('stays read when the bell is mounted again and when the page is loaded again, from the rows this browser kept, with no copy of the marks', async () => {
    saveFeed(`|u${who}@x.com`, many(150))
    vi.spyOn(more, 'notifications').mockReturnValue(new Promise(() => undefined))
    vi.spyOn(more, 'markAllBellRead').mockResolvedValue({ upto: now })
    const first = mount()
    await flush()
    open()
    markAll()
    await flush()
    first.stop()
    expect(Object.keys(localStorage).filter((k) => k.includes('read'))).toEqual([])
    // Mounted again in the same page.
    const again = mount()
    await flush()
    expect(badge()).toBe('0')
    again.stop()
    // A page loaded again: nothing is held and the server's list has not answered; the rows this browser kept for it say they are read.
    forgetRead()
    const reload = mount()
    await flush()
    expect(badge()).toBe('0')
    open()
    expect(document.querySelectorAll('.nf').length).toBeGreaterThan(0)
    expect(loadFeed(`|u${who}@x.com`)?.every((r) => r.read)).toBe(true)
    reload.stop()
  }, 20_000)

  it('tells the build\'s own list too, and says so when that one is not taken, while the server\'s part stays read', async () => {
    saveFeed(`|u${who}@x.com`, many(5))
    vi.spyOn(more, 'notifications').mockReturnValue(new Promise(() => undefined))
    const all = vi.spyOn(more, 'markAllBellRead').mockResolvedValue({ upto: now })
    const readAll = vi.fn(() => Promise.reject(new Error('offline')))
    const extras: V2Extras = { bell: [], bellMore: { readAll, dismiss: () => undefined, archive: { items: [], load: () => undefined, loading: false, words: { none: 'n' } } } }
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)
    act(() => root.render(<V2ExtrasContext.Provider value={extras}><Harness /></V2ExtrasContext.Provider>))
    await flush()
    open()
    markAll()
    await flush()
    expect(readAll).toHaveBeenCalledTimes(1)
    expect(all).toHaveBeenCalledTimes(1)
    expect(toast).toHaveBeenCalledTimes(1)
    expect(toast).toHaveBeenCalledWith(copy.markAllFailed, 'error')
    expect(badge()).toBe('0')
    act(() => root.unmount())
  })

  it('says so, and puts the rows back, when the build\'s list is taken but the server\'s is not', async () => {
    saveFeed(`|u${who}@x.com`, many(5))
    vi.spyOn(more, 'notifications').mockReturnValue(new Promise(() => undefined))
    vi.spyOn(more, 'markAllBellRead').mockRejectedValue(new Error('offline'))
    const readAll = vi.fn(() => Promise.resolve())
    const extras: V2Extras = { bell: [], bellMore: { readAll, dismiss: () => undefined, archive: { items: [], load: () => undefined, loading: false, words: { none: 'n' } } } }
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)
    act(() => root.render(<V2ExtrasContext.Provider value={extras}><Harness /></V2ExtrasContext.Provider>))
    await flush()
    const before = badge()
    open()
    markAll()
    await flush()
    expect(readAll).toHaveBeenCalledTimes(1)
    expect(toast).toHaveBeenCalledWith(copy.markAllFailed, 'error')
    expect(badge()).toBe(before)
    act(() => root.unmount())
  })

  it('takes the time the server says for what its list does not hold', async () => {
    saveFeed(`|u${who}@x.com`, many(3))
    vi.spyOn(more, 'notifications').mockReturnValue(new Promise(() => undefined))
    vi.mocked(more.bellRead).mockResolvedValue({ read: [], upto: now + 1 })
    const m = mount()
    await act(() => new Promise((r) => setTimeout(r, 3100)))
    // The three rows are the server's and say they are unread; the time reads only what is not on its list.
    expect(badge()).toBe('3')
    m.stop()
  }, 20_000)
})
