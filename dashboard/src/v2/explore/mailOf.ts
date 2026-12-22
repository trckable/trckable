// The daily email's lines, from the same numbers the briefing reads: the sentence, the four figures, and the biggest changes.
import { fmtInt } from '../../lib/format'
import { mult } from '../briefing/model'
import { explain, type Cause } from '../why/model'
import { copy } from './copy'
import type { Briefing } from './types'
import { midTruncate } from '../../features/signals/surge'

/** How much a number moved as the sentence and the figure beside the people both write it: "10%", or "2.1x" from a doubling. */
const movedBy = (pct: number): string => (pct >= 100 ? mult(pct / 100 + 1) : `${Math.abs(Math.round(pct))}%`)

/** A cause in words: no value is Direct, and the bare slash is the home page. */
function nameOf(v: string): string {
  if (v === '/') return copy.homePage
  return v ? midTruncate(v, 36) : copy.direct
}

function sentence(name: string, kind: string, pct: number | null, diff: number, top?: Cause): string {
  if (kind === 'few') return copy.sayFew
  if (kind === 'flat') return copy.sayFlat
  if (kind === 'mix') return copy.sayMix(name)
  if (pct === null) return copy.sayNew(name)
  const moved = (pct < 0 ? copy.sayFell : copy.sayRose)(name, movedBy(pct))
  if (!top) return copy.sayEnd(moved)
  // "Mostly" only when it is more than half of the move.
  const place = top.value === '/' ? copy.theHomePage : nameOf(top.value)
  return (diff !== 0 && top.diff / diff > 0.5 ? copy.sayMostly : copy.sayLed)(moved, place)
}

/** The daily email's lines from the same numbers: the sentence, the four figures, and the biggest changes. */
export function mailOf(d: Briefing) {
  const cur = { ...d.report.current, series: d.report.current.series ?? [] }
  const prev = d.report.previous ? { ...d.report.previous, series: d.report.previous.series ?? [] } : undefined
  const w = prev ? explain(cur, prev, 'visitors') : null
  return {
    headline: w ? sentence(copy.people, w.kind, w.pct, w.diff, w.causes[0]) : copy.sayChoose,
    facts: d.kcs.map((k) => ({ n: k.val, u: k.label.toLowerCase(), t: k.note.t })),
    claims: (w?.causes ?? []).slice(0, 3).map((k) => `${nameOf(k.value)}: ${fmtInt(k.was)} → ${fmtInt(k.now)}`),
  }
}
