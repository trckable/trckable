// The words of a pin, shared by the 3D globe and the flat map: its hover tip and the line the keyboard reads out.
import { countryName } from '../../../lib/format'
import { copy } from '../copy'
import type { Pin } from './geo'

export const placeOf = (p: Pin) => (p.city ? `${p.city}, ${countryName(p.cc)}` : countryName(p.cc))

/** A marker of several people says how many and where; one person, where and on what. */
export const tipText = (p: Pin, crowd: number | null) => {
  const n = crowd ?? p.crowd
  return n > 1 ? copy.crowdTip(n, p.city || countryName(p.cc)) : copy.spotTip(placeOf(p), n, p.path)
}

export const nameOf = (p: Pin) => `${p.city || countryName(p.cc)} · ${p.path}`
