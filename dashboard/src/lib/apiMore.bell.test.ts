import { afterEach, describe, expect, it, vi } from 'vitest'
import { more } from './apiMore'

const reply = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }))

afterEach(() => vi.unstubAllGlobals())

describe('the bell\'s read marks', () => {
  it('sends the ids of a mark in requests of the size the server takes', async () => {
    const f = vi.fn(() => reply({ read: [] }))
    vi.stubGlobal('fetch', f)
    await more.markBellRead(Array.from({ length: 250 }, (_, i) => `n:${i}`))
    const sizes = (f.mock.calls as unknown as [string, { body: string }][]).map((c) => (JSON.parse(c[1].body) as { read: string[] }).read.length)
    expect(sizes.sort((a, b) => b - a)).toEqual([100, 100, 50])
  })

  it('marks all with one request that carries no ids', async () => {
    const f = vi.fn(() => reply({ upto: 77 }))
    vi.stubGlobal('fetch', f)
    expect(await more.markAllBellRead()).toEqual({ upto: 77 })
    expect(f).toHaveBeenCalledTimes(1)
    expect((f.mock.calls as unknown as [string, { body: string }][])[0][1].body).toBe('{"all":true}')
  })

  it('shares one read between the bell and the setup ring, until a mark is made', async () => {
    const f = vi.fn(() => reply({ read: ['a'], upto: 5 }))
    vi.stubGlobal('fetch', f)
    const first = more.bellRead()
    await first
    expect(more.bellRead()).toBe(first)
    expect(f).toHaveBeenCalledTimes(1)
    await more.markAllBellRead()
    expect(more.bellRead()).not.toBe(first)
  })

  it('does not hand a read that was on its way when a mark began to one that asks after it', async () => {
    const f = vi.fn(() => reply({ read: [], upto: 0 }))
    vi.stubGlobal('fetch', f)
    const before = more.bellRead()
    const marking = more.markBellRead(['a'])
    expect(more.bellRead()).not.toBe(before)
    await marking
    expect(more.bellRead()).not.toBe(before)
  })
})
