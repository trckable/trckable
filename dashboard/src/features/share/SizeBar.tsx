// Over the picture, one row of two menus: the period (for a card that has a span of time) and the size, from the sizes
// the place offers, the picture taking the one picked.
import { ChevronDown, RectangleHorizontal, RectangleVertical, Square } from 'lucide-react'
import { Popover } from '../../kit'
import type { ISODate } from '../../lib/dates'
import { formatOf, hasPeriod, type CardId, type Look } from './card'
import { copy } from './copy'
import { PeriodRange } from './PeriodRange'
import { placeOf, type Place } from './places'

type Props = {
  place: Place
  size: number
  card: CardId
  look: Pick<Look, 'period' | 'from' | 'to'>
  today: ISODate
  /** The site's first day with data: the earliest a custom period may start. */
  first?: string
  onSize: (i: number) => void
  onPeriod: (p: Look['period']) => void
  onRange: (from: string, to: string) => void
}

/** The little outline of a size: wide, square or tall. */
function Shape({ w, h }: { w: number; h: number }) {
  let Icon = Square
  if (w > h) Icon = RectangleHorizontal
  if (w < h) Icon = RectangleVertical
  return <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
}

export function SizeBar({ place, size, card, look, today, first, onSize, onPeriod, onRange }: Props) {
  const sizes = placeOf(place).sizes.map((s) => ({ ...s, f: formatOf(s.shape) }))
  const now = sizes[size] ?? sizes[0]
  return (
    <div className="sd-chips">
      {hasPeriod(card) && <PeriodRange look={look} today={today} first={first} onPeriod={onPeriod} onRange={onRange} />}
      <Popover
        label={copy.shape}
        className="sd-pop"
        trigger={(p) => (
          <button type="button" className="sd-drop" {...p} aria-haspopup="menu" aria-label={`${copy.shape}: ${copy.sizes[now.name]}`}>
            <Shape w={now.f.w} h={now.f.h} />
            <span>{copy.sizes[now.name]}</span>
            <ChevronDown size={10} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      >
        {(close) => (
          <div className="sd-menu" role="menu" aria-label={copy.shape}>
            {sizes.map((s, i) => (
              <button key={s.name + s.shape} type="button" role="menuitemradio" aria-checked={i === size} onClick={() => { onSize(i); close() }}>
                <Shape w={s.f.w} h={s.f.h} />
                <span className="sd-menu-name">{copy.sizes[s.name]}</span>
                <span className="sd-px">{s.f.w}×{s.f.h}</span>
              </button>
            ))}
          </div>
        )}
      </Popover>
    </div>
  )
}
