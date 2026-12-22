// The quiet row under a card's rows: Details (the open table in full) on the left, More (the card's other tables) on the
// right. It sits in the free space under the five rows, so the card is no taller for it.
import { ChevronDown } from 'lucide-react'
import { Popover } from '../../kit'
import '../../components/sheet.css'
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

/** Whether the tab has anything to open in full: Google's table once connected and enough, the report's tabs with rows, the funnel, the goals and the customers always (their editors, and the list with its paging, live there). */
function useHasMore(tab: OneTab, report: Report | null, x: XCtx, c: DataCtx): boolean {
  const g = useTab('search', c, tab === 'keyword')
  if (tab === 'keyword') {
    const d = g.state === 'ok' ? (g.data as Search) : null
    return !!d && d.on && d.enough && searchRows(d).length > 0
  }
  if (tab === 'funnels' || tab === 'goals' || tab === 'customers') return true
  return !!report && reportRows(tab, report, x.money).length > 0
}

export function CardFoot({ id, tab, report, x, c }: { id: CardId; tab: OneTab; report: Report | null; x: XCtx; c: DataCtx }) {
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
        <Popover
          label={words.moreLabel(card.cards[id])}
          className="menu"
          trigger={(p) => (
            <button type="button" className="xop-fb" {...p} aria-haspopup="menu" aria-label={words.moreLabel(card.cards[id])}>
              {words.more}
              <ChevronDown size={13} aria-hidden="true" />
            </button>
          )}
        >
          {(close) => (
            <div className="menu-list" role="menu" aria-label={words.moreLabel(card.cards[id])}>
              {moreOf(id).map((t) => (
                <button key={t} type="button" role="menuitem" data-xmore={t} onClick={() => { close(); openDetails(t) }}>
                  {copy.sub[t]}
                </button>
              ))}
            </div>
          )}
        </Popover>
      )}
    </div>
  )
}
