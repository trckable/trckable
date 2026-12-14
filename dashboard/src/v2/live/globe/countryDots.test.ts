import { describe, expect, it } from 'vitest'
import { dotsIn, flatOf } from './countryDots'

const RAD = Math.PI / 180
/** Three dots in the engine's layout (cos latitude, sin latitude, longitude): Berlin, the Atlantic and Tokyo. */
const dots = new Float32Array([
  Math.cos(52.5 * RAD), Math.sin(52.5 * RAD), 13.4,
  Math.cos(30 * RAD), Math.sin(30 * RAD), -40,
  Math.cos(35.7 * RAD), Math.sin(35.7 * RAD), 139.7,
])

describe('the dots of a country', () => {
  it('are the ones inside its outline', () => {
    expect(dotsIn('DE', dots)).toEqual([0])
    expect(dotsIn('JP', dots)).toEqual([6])
    expect(dotsIn('XX', dots)).toEqual([])
  })

  it('puts a place on the flat map', () => {
    expect(flatOf(0, 0)).toEqual([500, 250])
  })
})
