// The story as data: which slides a site has, in order, and what each says. The dialog draws these facts and the
// picture made for sharing draws the same ones, so the two never differ.
import { countryName, dateFmt, fmtFixed, fmtInt } from '../../lib/format'
import { tag } from '../../i18n'
import { fmtDay } from '../../lib/dates'
import type { Milestone } from '../../lib/api'
import { tileLabel } from '../milestones/words'
import { copy } from './copy'
import { TITLES, type TitleId, type Wrapped } from './types'

export type SlideId = 'intro' | 'started' | 'people' | 'best' | 'sources' | 'milestones' | 'title' | 'outro'

/** The eight slides, in order. */
export const ORDER: SlideId[] = ['intro', 'started', 'people', 'best', 'sources', 'milestones', 'title', 'outro']

/** The most milestone badges one slide holds; the rest are counted. */
export const BADGES = 6

export interface Row {
  label: string
  value: string
  /** A country's two letters, for its flag. */
  flag?: string
}

export interface Facts {
  id: SlideId
  /** The year's numbers the slide's art is drawn from. */
  src: Wrapped
  kicker?: string
  big?: string
  /** The big figure as a number, for the count-up. */
  count?: number
  lines: string[]
  rows: Row[]
  /** People per day, with the day of the best one marked. */
  spark?: { values: number[]; at: number }
  badges: { id: string; kind: Milestone['kind']; text: string; day: string }[]
  more?: string
  titles?: { names: string[]; pick: number }
}

/** The slides this year has: the milestones slide goes when none were unlocked, the sources slide when no source or country is known. */
export function slidesOf(w: Wrapped): SlideId[] {
  const has: Partial<Record<SlideId, boolean>> = { milestones: w.milestones.length > 0, sources: !!(w.source || w.country) }
  return ORDER.filter((id) => has[id] ?? true)
}

/** The name of a month ("YYYY-MM") in the page's language. */
const monthName = (ym: string) => dateFmt(tag ?? 'en-US', { month: 'long', timeZone: 'UTC' }).format(new Date(ym + '-01T12:00:00Z'))

const dayIndex = (year: number, day: string) => Math.round((Date.parse(day + 'T00:00:00Z') - Date.UTC(year, 0, 1)) / 86_400_000)

export const titleName = (id: TitleId) => copy.title[id]

const base = (id: SlideId, src: Wrapped): Facts => ({ id, src, lines: [], rows: [], badges: [] })

/** What a slide says of the year. `site` is the domain, as the page shows it. */
export function factsOf(id: SlideId, w: Wrapped, site: string): Facts {
  const f = base(id, w)
  switch (id) {
    case 'intro':
      return { ...f, big: copy.intro.title(site), lines: [copy.intro.line(w.year)] }
    case 'started':
      return { ...f, kicker: copy.started.kicker, big: fmtDay(w.start ?? '', { weekday: true }) }
    case 'people':
      return { ...f, kicker: copy.people.kicker, big: fmtInt(w.people), count: w.people, lines: w.growth ? [copy.people.growth(fmtFixed(w.growth.factor, 1), monthName(w.growth.since))] : [] }
    case 'best': {
      const best = w.best_day
      if (!best) return f
      return { ...f, kicker: copy.best.kicker, big: fmtDay(best.day, { weekday: true }), lines: [copy.best.people(fmtInt(best.people))], spark: { values: w.series, at: dayIndex(w.year, best.day) } }
    }
    case 'sources': {
      const rows: Row[] = []
      if (w.source) rows.push({ label: copy.sources.source, value: w.source })
      if (w.country) rows.push({ label: copy.sources.country, value: countryName(w.country), flag: w.country })
      return { ...f, kicker: copy.sources.kicker, rows }
    }
    case 'milestones': {
      const shown = w.milestones.slice(-BADGES)
      const badges = shown.map((m) => ({ id: m.kind + m.step, kind: m.kind, text: tileLabel({ ...m, created_at: 0, new: false, shared: false }, true), day: fmtDay(m.day) }))
      return { ...f, kicker: copy.milestones.kicker, big: fmtInt(w.milestones.length), count: w.milestones.length, badges, more: w.milestones.length > shown.length ? copy.milestones.more(fmtInt(w.milestones.length - shown.length)) : undefined }
    }
    case 'title': {
      const pick = Math.max(0, TITLES.indexOf(w.title ?? 'steady_builder'))
      return { ...f, kicker: copy.title.kicker, big: titleName(TITLES[pick]), titles: { names: TITLES.map(titleName), pick } }
    }
    case 'outro': {
      const lines = [copy.outro.people(fmtInt(w.people))]
      if (w.source) lines.push(copy.outro.source(w.source))
      else if (w.country) lines.push(copy.outro.country(countryName(w.country)))
      lines.push(copy.outro.named(titleName(w.title ?? 'steady_builder')))
      return { ...f, big: copy.outro.title(w.year), lines, spark: { values: w.series, at: -1 } }
    }
  }
}
