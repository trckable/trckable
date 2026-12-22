// The parts of a card's body that every tab shares: its rows, five grey rows while it reads, and the line (with its one action) when it has nothing.
import type { ReactNode } from 'react'
import { SearchX } from 'lucide-react'
import { Flag } from '../ui/Flag'
import { copy } from './copy'
import type { XCtx } from './ctx'
import { CARD_ROWS, type OneRow } from './data/onePage'
import { valueOf } from './filters'
import type { OneTab } from './onePageCards'
import { rowMark } from './rowMarks'
import type { Tab } from './types'

/** The rows of a table; `after` adds quiet columns behind the number (the details window's change and extra columns), `open` makes a row with no filter of its own a button (a customer), `titled` says a page by its title, the path beside it (without it the title shows on hover). */
export function Rows({ rows, tab, x, after, open, titled }: { titled?: boolean; rows: OneRow[]; tab: OneTab; x: XCtx; after?: (r: OneRow) => ReactNode; open?: (r: OneRow) => void }) {
  return (
    <>
      {rows.map((r) => {
        const title = r.row?.title
        const on = !!r.pick && valueOf(x.filters, r.pick.dim) === r.pick.value
        const inner = (
          <>
            <span className="mk-bar">
              <i style={{ width: `${r.bar * 100}%` }} />
              <span>
                {r.row?.code && <><Flag code={r.row.code} />{' '}</>}
                {r.row && rowMark(tab as Tab, r.row)}
                {titled && title ? <><b className="xop-t">{title}</b> <small>{r.name}</small></> : r.name}
              </span>
            </span>
            <span className="mk-n">{r.shown}</span>
            {after?.(r)}
          </>
        )
        const pick = r.pick
        if (pick)
          return (
            <button key={r.key} type="button" className={`xrw xop-row${on ? ' sel' : ''}`} data-xd={pick.dim} data-xv={pick.value} title={title ? `${title} · ${r.name}` : r.name} onClick={() => x.pick(pick.dim, pick.value)}>
              {inner}
            </button>
          )
        if (open)
          return (
            <button key={r.key} type="button" className="xrw xop-row" title={r.name} onClick={() => open(r)}>
              {inner}
            </button>
          )
        return (
          <div key={r.key} className="xrw xop-row" title={r.name}>
            {inner}
          </div>
        )
      })}
    </>
  )
}

export function Skeleton() {
  return (
    <div className="xop-sk" aria-busy="true" aria-label={copy.loading}>
      {Array.from({ length: CARD_ROWS }, (_, i) => <i key={i} className="sk" />)}
    </div>
  )
}

export function Empty({ text, action }: { text: string; action?: { label: string; run: () => void } | null }) {
  return (
    <div className="xop-empty">
      <SearchX size={18} aria-hidden="true" />
      <p>{text}</p>
      {action && <button type="button" className="xb" onClick={action.run}>{action.label}</button>}
    </div>
  )
}
