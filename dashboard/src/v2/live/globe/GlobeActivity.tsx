// Activity: what just happened on the site as a row of cards, newest first, ten at most. A card has the face, the place,
// how long ago and what: the page they came to, the goal they reached, or the page they left (idle for five minutes).
// A new card slides in at the start. A card opens the visitor's card on the map.
import { useState } from 'react'
import { countryName } from '../../../lib/format'
import { nameOf } from '../../../lib/visitor'
import type { Row } from '../../../features/live/model'
import { copy } from '../copy'
import { useArrivals } from '../useArrivals'
import { Flag } from '../../ui/Flag'
import { GlobeFace } from './GlobeFace'
import { emptyActivity, stepActivity, type Activity, type Card, type Did } from './rooms'

const textOf = (d: Did): string => {
  if (d.t === 'goal') return d.name
  return d.t === 'left' ? copy.actLeft(d.path) : copy.actView(d.path)
}
const pathOf = (d: Did): string => (d.t === 'goal' ? d.name : d.path)

/** "now" under a minute, then minutes, then hours. */
export const sinceOf = (ms: number): string => {
  const m = Math.floor(Math.max(0, ms) / 60_000)
  if (m < 1) return copy.actNow
  return m < 60 ? copy.actMin(m) : copy.actHour(Math.floor(m / 60))
}

/** The cards, kept between looks: each look at the people adds what is new. */
export function useActivity(rows: Row[], clock: number): Card[] {
  const [kept, keep] = useState<Activity>(() => stepActivity(emptyActivity(), rows, clock))
  const next = stepActivity(kept, rows, clock)
  if (next !== kept) keep(next)
  return next.cards
}

export function GlobeActivity({ rows, clock, active, onPick }: { rows: Row[]; clock: number; active: string | null; onPick: (key: string) => void }) {
  const cards = useActivity(rows, clock)
  const marks = useArrivals(cards.map((c) => c.id))
  return (
    <div className="gact">
      {cards.length === 0 && <p className="mk-quiet gempty">{copy.nobody}</p>}
      {cards.map((c) => (
        <button key={c.id} type="button" className={`gac${marks.has(c.id) ? ' arriving' : ''}${active === c.key ? ' on' : ''}`} aria-label={c.visitor ? nameOf(c.visitor) : undefined} onClick={() => onPick(c.key)}>
          <span className="gac-top">
            <GlobeFace visitor={c.visitor} country={c.country} size={28} />
            <span className="gac-who">
              <span className="gac-place">
                {c.country && <Flag code={c.country} />}
                <span>{c.city || (c.country ? countryName(c.country) : '')}</span>
              </span>
              <span className="mk-quiet gac-time">
                {sinceOf(clock - c.at)}
                {c.fresh && <span className="gnew-badge">{copy.newBadge}</span>}
              </span>
            </span>
          </span>
          <span className={`gac-did mono${c.did.t === 'left' ? ' gac-gone' : ''}`} title={pathOf(c.did)}>{textOf(c.did)}</span>
        </button>
      ))}
    </div>
  )
}
