// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { keepMap, MAP_KEY, readMap } from './viewMode'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('the globe view\'s map choice', () => {
  it('is 3D until 2D is chosen, and 2D stays chosen', () => {
    expect(readMap()).toBe('3d')
    keepMap('2d')
    expect(localStorage.getItem(MAP_KEY)).toBe('2d')
    expect(readMap()).toBe('2d')
    keepMap('3d')
    expect(readMap()).toBe('3d')
  })

  it('falls back to 3D when the store throws, and forgets quietly', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readMap()).toBe('3d')
    expect(() => keepMap('2d')).not.toThrow()
  })
})
