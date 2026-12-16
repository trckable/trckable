// The card's period as one button showing it ("Last 30 days", "17 Nov – 16 Dec 2026"): its menu lists the periods, and
// under "Custom range" our own calendar takes a first and a last day, between the site's first data and today.
import { CalendarDays, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Popover } from '../../kit'
import { fmtDay, type ISODate } from '../../lib/dates'
import { Calendar } from '../../v2/ui/PeriodCalendar'
import { PERIODS, type Look } from './card'
import { copy } from './copy'
import { openRange } from './range'

type Props = {
  look: Pick<Look, 'period' | 'from' | 'to'>
  today: ISODate
  /** The site's first day with data: the earliest day the calendar offers. */
  first?: string
  onPeriod: (p: Look['period']) => void
  onRange: (from: string, to: string) => void
}

const PRESETS = PERIODS.filter((p) => p !== 'custom')

/** The period in words: "Last 30 days", or the two days of a custom one. */
export function periodLabel(look: Pick<Look, 'period' | 'from' | 'to'>): string {
  if (look.period !== 'custom') return copy.periodNow[look.period]
  if (!look.from || !look.to) return copy.periods.custom
  return `${fmtDay(look.from)} – ${fmtDay(look.to, { year: true })}`
}

function Panel({ look, today, first, onPeriod, onRange, close }: Props & { close: () => void }) {
  const [calendar, setCalendar] = useState(look.period === 'custom')
  const range = look.from && look.to ? { from: look.from, to: look.to } : openRange(today, first)
  return (
    <div className="sd-menu" role="menu" aria-label={copy.period}>
      {PRESETS.map((p) => (
        <button key={p} type="button" role="menuitemradio" aria-checked={p === look.period} onClick={() => { onPeriod(p); close() }}>
          {copy.periods[p]}
        </button>
      ))}
      <button type="button" role="menuitemradio" aria-checked={look.period === 'custom'} aria-expanded={calendar} onClick={() => setCalendar((c) => !c)}>
        {copy.periods.custom}
        <ChevronDown size={12} strokeWidth={1.75} aria-hidden="true" className="sd-menu-more" />
      </button>
      {calendar && (
        <div className="mk sd-cal">
          <Calendar p={{ customRange: range, today, min: first, single: true, compact: true }} onApply={(a, b) => { onRange(a, b); close() }} />
        </div>
      )}
    </div>
  )
}

export function PeriodRange(props: Props) {
  const label = periodLabel(props.look)
  return (
    <Popover
      label={copy.period}
      className="sd-pop"
      trigger={(p) => (
        <button type="button" className="sd-drop" {...p} aria-haspopup="menu" aria-label={`${copy.period}: ${label}`} title={label}>
          <CalendarDays size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>{label}</span>
          <ChevronDown size={10} strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
    >
      {(close) => <Panel {...props} close={close} />}
    </Popover>
  )
}
