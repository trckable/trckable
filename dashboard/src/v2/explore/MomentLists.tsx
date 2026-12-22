// The four short lists of a picked moment: where people came from, their pages, countries and devices, five rows each
// with a bar. The report is given; the window around it (MomentWindow) reads it. Loading, failed and empty each have a shape.
import type { Report } from '../../lib/api'
import { Flag } from '../ui/Flag'
import { XError } from '../ui/XBits'
import { CARD_ROWS, reportRows } from './data/onePage'
import { copy } from './momentCopy'
import './moment.css'
import { rowMark } from './rowMarks'
import type { Tab } from './types'

const LISTS = ['sources', 'countries', 'pages', 'devices'] as const satisfies readonly (Tab & keyof typeof copy.lists)[]

export type MomentState = { state: 'loading' } | { state: 'error'; message?: string; retry: () => void } | { state: 'ready'; report: Report }

export function MomentLists({ of, money }: { of: MomentState; money: (minor: number) => string }) {
  if (of.state === 'error') return <XError title={copy.failed} hint={of.message} onRetry={of.retry} />
  return (
    <div className="xmo-lists" aria-busy={of.state === 'loading'}>
      {LISTS.map((tab) => (
        <section key={tab} className="xmo-list" data-xmo={tab} aria-label={copy.lists[tab]}>
          <h4>{copy.lists[tab]}</h4>
          <div className="xmo-rows">
            {of.state === 'loading' ? <Skeleton /> : <Rows tab={tab} report={of.report} money={money} />}
          </div>
        </section>
      ))}
    </div>
  )
}

function Skeleton() {
  return (
    <div className="xmo-sk" aria-label={copy.loading}>
      {Array.from({ length: CARD_ROWS }, (_, i) => <i key={i} className="sk" />)}
    </div>
  )
}

function Rows({ tab, report, money }: { tab: Tab; report: Report; money: (minor: number) => string }) {
  const rows = reportRows(tab, report, money)
  if (rows.length === 0) return <p className="xmo-none">{copy.none}</p>
  return (
    <>
      {rows.map((r) => (
        <div key={r.key} className="xmo-row" title={r.name}>
          <span className="mk-bar">
            <i style={{ width: `${r.bar * 100}%` }} />
            <span>
              {r.row?.code && <><Flag code={r.row.code} />{' '}</>}
              {r.row && rowMark(tab, r.row)}
              {r.name}
            </span>
          </span>
          <span className="mk-n">{r.shown}</span>
        </div>
      ))}
    </>
  )
}
