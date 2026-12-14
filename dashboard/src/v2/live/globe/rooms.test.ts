import { describe, expect, it } from 'vitest'
import { IDLE_MS, type Row } from '../../../features/live/model'
import { emptyActivity, roomsOf, stepActivity } from './rooms'
import { tintOf, pinsOf } from './geo'

const row = (key: string, path: string, o: Partial<Row> = {}): Row => ({ kind: 'pageview', ts: 1000, last: 1000, path, visitor: key, key, country: 'de', ...o })

describe('rooms', () => {
  it('groups the people by the page they are on, the busiest first, then by path', () => {
    const rooms = roomsOf([row('a', '/b'), row('b', '/a'), row('c', '/b'), row('d', '/c'), row('e', '/c')])
    expect(rooms.map((r) => [r.path, r.rows.length])).toEqual([['/b', 2], ['/c', 2], ['/a', 1]])
  })

  it('has no room for a page nobody is on, and none at all when nobody is', () => {
    expect(roomsOf([row('a', '/x')]).map((r) => r.path)).toEqual(['/x'])
    expect(roomsOf([])).toEqual([])
  })

  it('moves a visitor to the room of their new page', () => {
    const before = roomsOf([row('a', '/one'), row('b', '/one')])
    expect(before.map((r) => r.path)).toEqual(['/one'])
    const after = roomsOf([row('a', '/two', { last: 2000 }), row('b', '/one')])
    expect(after.map((r) => [r.path, r.rows.map((x) => x.key)])).toEqual([['/one', ['b']], ['/two', ['a']]])
  })
})

describe('activity', () => {
  it('starts with who is there, newest first, and adds a card for a new page or goal', () => {
    const a = stepActivity(emptyActivity(), [row('a', '/1', { ts: 1000 }), row('b', '/2', { ts: 2000 })], 3000)
    expect(a.cards.map((c) => c.key)).toEqual(['b', 'a'])
    const b = stepActivity(a, [row('a', '/1', { ts: 1000 }), row('b', '/2', { ts: 2000 }), row('c', '', { ts: 3000, kind: 'goal', goal: 'buy', label: 'Buy', path: '/pay' })], 3500)
    expect(b.cards[0].did).toEqual({ t: 'goal', name: 'Buy' })
    expect(stepActivity(b, [row('a', '/1', { ts: 1000, last: 3400 }), row('b', '/2', { ts: 2000 }), row('c', '/pay', { ts: 3000, kind: 'goal', goal: 'buy', label: 'Buy' })], 3600).cards).toHaveLength(3)
  })

  it('writes "left" with the last page when somebody goes idle, and nothing for a person who only reads', () => {
    const a = stepActivity(emptyActivity(), [row('a', '/1', { ts: 1000, last: 1000 })], 2000)
    const same = stepActivity(a, [row('a', '/1', { ts: 1000, last: 5000 })], 5000)
    expect(same.cards).toHaveLength(1)
    const gone = stepActivity(same, [], 5000 + IDLE_MS)
    expect(gone.cards[0].did).toEqual({ t: 'left', path: '/1' })
    expect(gone.cards[0].at).toBe(5000 + IDLE_MS)
    expect(gone.cards).toHaveLength(2)
  })

  it('returns the same state when nothing changed, and keeps ten cards', () => {
    const rows = Array.from({ length: 14 }, (_, i) => row(`v${i}`, `/${i}`, { ts: 1000 + i }))
    const a = stepActivity(emptyActivity(), rows, 5000)
    expect(a.cards).toHaveLength(10)
    expect(stepActivity(a, rows, 5000)).toBe(a)
  })
})

describe('the tinted countries', () => {
  it('are the countries of the people on the site, once each', () => {
    const pins = pinsOf([row('a', '/', { country: 'de' }), row('b', '/', { country: 'de' }), row('c', '/', { country: 'jp' }), row('d', '/', { country: 'zz' })])
    expect(tintOf(pins)).toEqual(['DE', 'JP'])
  })
})

describe('the new badge', () => {
  it('follows what the server said, and is never guessed', () => {
    const a = stepActivity(emptyActivity(), [row('a', '/1', { new: true }), row('b', '/2', { ts: 2000 })], 3000)
    expect(a.cards.find((c) => c.key === 'a')?.fresh).toBe(true)
    expect(a.cards.find((c) => c.key === 'b')?.fresh).toBeUndefined()
  })
})
