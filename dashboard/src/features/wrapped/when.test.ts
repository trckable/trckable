// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { dismiss, dismissed, wrappedYear } from './when'

describe('when Wrapped is offered', () => {
  it('is December for the year that ends, January for the year that just ended', () => {
    expect(wrappedYear(new Date(2026, 11, 1))).toBe(2026)
    expect(wrappedYear(new Date(2026, 11, 31, 23, 59))).toBe(2026)
    expect(wrappedYear(new Date(2027, 0, 1))).toBe(2026)
    expect(wrappedYear(new Date(2027, 0, 31))).toBe(2026)
  })

  it('is never offered from February to November', () => {
    for (let month = 1; month <= 10; month++) expect(wrappedYear(new Date(2026, month, 15))).toBeNull()
  })
})

describe('putting the entry away', () => {
  beforeEach(() => localStorage.clear())
  it('is for one site and one year', () => {
    expect(dismissed('a', 2026)).toBe(false)
    dismiss('a', 2026)
    expect(dismissed('a', 2026)).toBe(true)
    expect(dismissed('b', 2026)).toBe(false)
    expect(dismissed('a', 2027)).toBe(false)
  })
})
