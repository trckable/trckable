import { describe, expect, it } from 'vitest'
import { faceSrc, faceTint } from './faceSvg'

describe('a face as a picture', () => {
  it('is an svg of the same face every time, drawn from the visitor id', () => {
    const a = decodeURIComponent(faceSrc('abc'))
    expect(a).toContain('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">')
    expect(a).toContain('stroke-width')
    expect(faceSrc('abc')).toBe(faceSrc('abc'))
    expect(faceSrc('abc')).not.toBe(faceSrc('xyz'))
  })

  it('has a soft tint colour the canvas can use', () => {
    expect(faceTint('abc')).toMatch(/^color\(srgb 0\.\d+ 0\.\d+ 0\.\d+\)$/)
  })
})
