// One card of the one page: its tabs, and five rows of the tab chosen, a bar behind each, the people on the right. A row
// tap filters the whole page. The card keeps one height, so a tab with fewer rows, or none, moves nothing.
import type { ReactNode } from 'react'
import { SearchX } from 'lucide-react'
import type { Report } from '../../lib/api'
import { can } from '../../lib/permissions'
import { XError, XSub } from '../ui/XBits'
import { Flag } from '../ui/Flag'
import { copy } from './copy'
import type { XCtx } from './ctx'
import { type DataCtx, useTab } from './data/useExplore'
import { CARD_ROWS, funnelRows, reportRows, searchRows, type OneRow } from './data/onePage'
import { valueOf } from './filters'
import { copy as words } from './onePageCopy'
import { type CardId, type OneTab, tabsOf } from './onePageCards'
import { CardFoot } from './CardFoot'
import { rowMark } from './rowMarks'
import type { Funnel, Search, Tab } from './types'

/** The rows of a table; `after` adds quiet columns behind the number (the details window's change and extra columns). */
export function Rows({ rows, tab, x, after }: { rows: OneRow[]; tab: OneTab; x: XCtx; after?: (r: OneRow) => ReactNode }) {
  return (
    <>
      {rows.map((r) => {
        const on = !!r.pick && valueOf(x.filters, r.pick.dim) === r.pick.value
        const inner = (
          <>
            <span className="mk-bar">
              <i style={{ width: `${r.bar * 100}%` }} />
              <span>
                {r.row?.code && <><Flag code={r.row.code} />{' '}</>}
                {r.row && rowMark(tab as Tab, r.row)}
                {r.name}
              </span>
            </span>
            <span className="mk-n">{r.shown}</span>
            {after?.(r)}
          </>
        )
        const pick = r.pick
        return pick ? (
          <button key={r.key} type="button" className={`xrw xop-row${on ? ' sel' : ''}`} data-xd={pick.dim} data-xv={pick.value} title={r.name} onClick={() => x.pick(pick.dim, pick.value)}>
            {inner}
          </button>
        ) : (
          <div key={r.key} className="xrw xop-row" title={r.name}>
            {inner}
          </div>
        )
      })}
    </>
  )
}

function Skeleton() {
  return (
    <div className="xop-sk" aria-busy="true" aria-label={copy.loading}>
      {Array.from({ length: CARD_ROWS }, (_, i) => <i key={i} className="sk" />)}
    </div>
  )
}

function Empty({ text, action }: { text: string; action?: { label: string; run: () => void } | null }) {
  return (
    <div className="xop-empty">
      <SearchX size={18} aria-hidden="true" />
      <p>{text}</p>
      {action && <button type="button" className="xb" onClick={action.run}>{action.label}</button>}
    </div>
  )
}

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

function emptyOf(tab: OneTab, x: XCtx): { text: string; action?: { label: string; run: () => void } | null } {
  if (tab === 'goals') return { text: words.none.goals, action: can('goal.create') ? { label: words.setUpGoal, run: () => x.connect('goals') } : null }
  if (tab === 'earners') return { text: words.none.earners, action: !x.conn.rev && can('payment.manage') ? { label: words.connectPay, run: () => x.connect('rev') } : null }
  if (tab === 'utm') return { text: words.none.utm }
  return { text: words.none.rows }
}

function Body({ tab, report, x, c }: { tab: OneTab; report: Report | null; x: XCtx; c: DataCtx }): ReactNode {
  if (tab === 'keyword') return <Keyword x={x} c={c} />
  if (tab === 'funnels') return <Funnels x={x} c={c} />
  if (!report) return <Skeleton />
  const rows = reportRows(tab, report, x.money)
  if (rows.length === 0) {
    const e = emptyOf(tab, x)
    return <Empty text={e.text} action={e.action} />
  }
  return <Rows rows={rows} tab={tab} x={x} />
}

export function OneCard({ id, tab, report, x, c, onTab }: { id: CardId; tab: OneTab; report: Report | null; x: XCtx; c: DataCtx; onTab: (t: OneTab) => void }) {
  const tabs = tabsOf(id)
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
