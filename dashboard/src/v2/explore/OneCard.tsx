// One card of the one page: its tabs, and five rows of the tab chosen, a bar behind each, the people on the right. A row
// tap filters the whole page. The card keeps one height, so a tab with fewer rows, or none, moves nothing.
import type { ReactNode } from 'react'
import type { Report } from '../../lib/api'
import { can } from '../../lib/permissions'
import { XError, XSub } from '../ui/XBits'
import { copy } from './copy'
import type { XCtx } from './ctx'
import { type DataCtx, useTab } from './data/useExplore'
import { funnelRows, reportRows, searchRows } from './data/onePage'
import { copy as words } from './onePageCopy'
import { type CardId, type OneTab, tabsOf } from './onePageCards'
import { CardFoot } from './CardFoot'
import { CustomersTab } from './CustomersTab'
import { Empty, Rows, Skeleton } from './OneBits'
import type { Funnel, Search } from './types'
import { unlinkedWords } from './unlinked'

/** What Google says of the searches, or the line that asks to connect it; read when the tab is opened. */
function Keyword({ x, c }: { x: XCtx; c: DataCtx }) {
  const r = useTab('search', c, true)
  if (r.state === 'loading') return <Skeleton />
  if (r.state === 'error') return <XError title={copy.failed} hint={r.message} onRetry={r.retry} />
  const d = r.data as Search
  if (!d.on) return <Empty text={words.googleOff} action={can('search.connect') ? { label: copy.connectTag, run: () => x.connect('search') } : null} />
  const rows = searchRows(d)
  if (!d.enough || rows.length === 0) return <Empty text={words.googleThin} />
  return (
    <>
      <Rows rows={rows} tab="keyword" x={x} />
      <p className="xop-from">{words.fromGoogle}</p>
    </>
  )
}

function Funnels({ x, c }: { x: XCtx; c: DataCtx }) {
  const r = useTab('funnels', c, true)
  if (r.state === 'loading') return <Skeleton />
  if (r.state === 'error') return <XError title={copy.failed} hint={r.message} onRetry={r.retry} />
  const rows = funnelRows(r.data as Funnel)
  return rows.length ? <Rows rows={rows} tab="funnels" x={x} /> : <Empty text={words.fewSteps} />
}

function emptyOf(tab: OneTab, x: XCtx, report: Report): { text: string; action?: { label: string; run: () => void } | null } {
  if (tab === 'goals') return { text: words.none.goals, action: can('goal.create') ? { label: words.setUpGoal, run: () => x.connect('goals') } : null }
  const unlinked = tab === 'earners' ? unlinkedWords(report, x) : null
  if (unlinked) return { text: unlinked.title, action: unlinked.action }
  if (tab === 'earners') return { text: words.none.earners, action: !x.conn.rev && can('payment.manage') ? { label: words.connectPay, run: () => x.connect('rev') } : null }
  if (tab === 'utm') return { text: words.none.utm }
  return { text: words.none.rows }
}

function Body({ tab, report, x, c }: { tab: OneTab; report: Report | null; x: XCtx; c: DataCtx }): ReactNode {
  if (tab === 'keyword') return <Keyword x={x} c={c} />
  if (tab === 'funnels') return <Funnels x={x} c={c} />
  if (tab === 'customers') return <CustomersTab x={x} />
  if (!report) return <Skeleton />
  const rows = reportRows(tab, report, x.money)
  if (rows.length === 0) {
    const e = emptyOf(tab, x, report)
    return <Empty text={e.text} action={e.action} />
  }
  return <Rows rows={rows} tab={tab} x={x} />
}

export function OneCard({ id, tab, report, x, c, onTab }: { id: CardId; tab: OneTab; report: Report | null; x: XCtx; c: DataCtx; onTab: (t: OneTab) => void }) {
  const tabs = tabsOf(id, x.conn.rev)
  return (
    <section className="xcp xop-card" data-xone={id} aria-label={words.cards[id]}>
      <div className="xcp-b">
        <XSub label={words.cards[id]} attr="otab" value={tab} items={tabs.map((t) => ({ key: t, label: words.tabs[t] }))} onPick={onTab} />
        <div className="xop-rows" data-otab-body={tab}>
          <Body tab={tab} report={report} x={x} c={c} />
        </div>
        <CardFoot id={id} tab={tab} report={report} x={x} c={c} />
      </div>
    </section>
  )
}
