// The quiet row under a card's rows: Details (the open table in full) on the left, More (the card's other tables) on the
// right. It sits in the free space under the five rows, so the card is no taller for it.
import { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { Report } from '../../lib/api'
import { copy } from './copy'
import type { XCtx } from './ctx'
import { type DataCtx, useTab } from './data/useExplore'
import { reportRows, searchRows } from './data/onePage'
import { copy as words } from './detailsCopy'
import { openDetails } from './detailsOpen'
import { copy as card } from './onePageCopy'
import { type CardId, moreOf, type OneTab } from './onePageCards'
import type { Search } from './types'
import './details.css'

/** Whether the tab has anything to open in full: Google's table once connected and enough, the report's tabs with rows, the funnel and the goals always (their editors live there). */
function useHasMore(tab: OneTab, report: Report | null, x: XCtx, c: DataCtx): boolean {
  const g = useTab('search', c, tab === 'keyword')
  if (tab === 'keyword') {
    const d = g.state === 'ok' ? (g.data as Search) : null
    return !!d && d.on && d.enough && searchRows(d).length > 0
  }
  if (tab === 'funnels' || tab === 'goals') return true
  return !!report && reportRows(tab, report, x.money).length > 0
}

/** The card's other tables, in a small menu that opens upward; Esc and a tap away shut it. */
function MoreList({ id, onPick }: { id: CardId; onPick: () => void }) {
  const tables = moreOf(id)
  useEffect(() => {
    const away = (e: Event) => {
      if (!(e.target as Element).closest('.xop-fm')) onPick()
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      onPick()
    }
    document.addEventListener('pointerdown', away)
    window.addEventListener('keydown', key, true)
    return () => {
      document.removeEventListener('pointerdown', away)
      window.removeEventListener('keydown', key, true)
    }
  }, [onPick])
  return (
    <div className="xop-more" role="menu">
      {tables.map((t) => (
        <button key={t} type="button" role="menuitem" data-xmore={t} onClick={() => { onPick(); openDetails(t) }}>
          {copy.sub[t]}
        </button>
      ))}
    </div>
  )
}

export function CardFoot({ id, tab, report, x, c }: { id: CardId; tab: OneTab; report: Report | null; x: XCtx; c: DataCtx }) {
  const [open, setOpen] = useState(false)
  const has = useHasMore(tab, report, x, c)
  const more = moreOf(id).length > 0
  if (!has && !more) return null
  return (
    <div className="xop-foot">
      {has ? (
        <button type="button" className="xop-fb" data-xdetails-open={tab} aria-label={words.detailsLabel(card.tabs[tab])} onClick={() => openDetails(tab)}>
          {words.details}
        </button>
      ) : <span />}
      {more && (
        <span className="xop-fm">
          <button type="button" className="xop-fb" aria-haspopup="menu" aria-expanded={open} aria-label={words.moreLabel(card.cards[id])} onClick={() => setOpen(!open)}>
            {words.more}
            <ChevronDown size={13} aria-hidden="true" />
          </button>
          {open && <MoreList id={id} onPick={() => setOpen(false)} />}
        </span>
      )}
    </div>
  )
}
