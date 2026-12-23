// The details window: one table of Explore in full, over the page, with its own scroll. A card's tab is a plain list (the
// card's own rows, all of them, with the change and at most two quiet columns, and a search); the funnel, the goals and
// Google's table keep their own views, and so does everything under More. A tap on a row filters the page and closes it.
// The shell takes what it shows as children: the moment under a click on the chart opens the same window.
import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { Modal } from '../../kit/Modal'
import { todayIn } from '../../lib/dates'
import { rangeWords } from '../dayWords'
import { copy as v2 } from '../copy'
import { setView } from '../../lib/url'
import { XError, XNote } from '../ui/XBits'
import { Boundary } from '../../components/Boundary'
import { Loading } from '../../components/loading/Loading'
import { copy } from './copy'
import type { XCtx } from './ctx'
import { columnsOf, detailRows, howOf, mapRowsOf } from './data/detailRows'
import { usePageReport, type DataCtx, useTab } from './data/useExplore'
import { copy as words } from './detailsCopy'
import { closeDetails, detailsAddress, narrowFrom } from './detailsOpen'
import { nameOf, toggled, toggledAny, valueOf } from './filters'
import { HOSTED } from './sections'
import { copy as one } from './onePageCopy'
import { Rows } from './OneBits'
import { PLAIN_TABS } from './onePageCards'
import { Card } from './Card'
import { copy as places } from './placesCopy'
import type { Table, Tab } from './types'
import { DbIp } from './views/DbIp'
import { HowBar } from './views/HowBar'
import { isPlaceTab, PlacesCard } from './views/Places'
import { NoSales } from './views/hosted/NoSales'
import { TopTiles } from './views/TopTiles'
import { XKcsPlain } from '../ui/XKcs'
import './details.css'

const PlacesMap = lazy(() => import('./PlacesMap'))

/** The card tabs that are one plain list. The funnel, the goals and Google's table keep their own views. */
const isPlain = (tab: Tab) => PLAIN_TABS.includes(tab)

/** The tables of plain rows that a search narrows. */
const SEARCHABLE: Tab[] = [...PLAIN_TABS, 'search', 'outbound', 'bversion', 'screens', 'languages', 'groups']
export const searchable = (tab: Tab) => SEARCHABLE.includes(tab) && !HOSTED.includes(tab)

type Search = { value: string; onChange: (v: string) => void; label: string }

/** The window itself: the one dialog frame (fixed size, the body scrolls, a full sheet on a phone) with the search in its pinned header. */
export function DetailsShell({ title, sub, onClose, search, list, tab, tools: own, children }: { title: string; tab?: string; sub?: string; onClose: () => void; search?: Search | null; tools?: ReactNode; list?: boolean; children: ReactNode }) {
  const tools = search && (
    <label className="xdw-q">
      <Search size={14} aria-hidden="true" />
      <input type="search" value={search.value} placeholder={words.search} aria-label={search.label} onChange={(e) => search.onChange(e.target.value)} />
    </label>
  )
  return (
    <Modal label={title} className={`xdw${list ? ' xdw-list' : ''}`} frame={{ title, subtitle: sub, size: 'lg', cancel: false, tools: own ?? tools }} focus="box" onClose={onClose}>
      <div className="mk xdw-mk" data-xwtab={tab}><Boundary reset={children}>{children}</Boundary></div>
    </Modal>
  )
}

function Plain({ tab, x, c, q }: { tab: Tab; x: XCtx; c: DataCtx; q: string }) {
  const r = usePageReport(c)
  const report = r.state === 'ok' ? r.data : null
  const onMap = useMemo(() => (report ? mapRowsOf(tab, report) : []), [tab, report])
  if (r.state === 'error') return <XError title={copy.failed} hint={r.message} onRetry={r.retry} />
  if (r.state !== 'ok') return <div className="xop-sk" aria-busy="true" aria-label={copy.loading}>{Array.from({ length: 8 }, (_, i) => <i key={i} className="sk" />)}</div>
  const all = detailRows(tab, r.data, x.money)
  const w = q.trim().toLowerCase()
  const rows = w ? all.filter((row) => `${row.name} ${row.row?.title ?? ''}`.toLowerCase().includes(w)) : all
  const cols = columnsOf(tab)
  const how = howOf(tab, r.data)
  const extra = all.some((row) => row.cols.some((v) => v !== '–')) ? cols : []
  if (tab === 'earners' && all.length === 0) return <NoSales x={x} report={r.data}><p className="mk-quiet xdw-none">{words.empty}</p></NoSales>
  if (rows.length === 0) return <p className="mk-quiet xdw-none">{w ? words.nothing : words.empty}</p>
  return (
    <>
    {how.length > 0 && <HowBar parts={how} of={r.data.current.kpis.visitors} selected={valueOf(x.filters, 'device_app')} onPick={x.pick} />}
    {onMap.length > 0 && !w && (
      <Suspense fallback={<Loading height={190} />}>
        <PlacesMap rows={onMap} onPick={(code) => x.pick('country', code)} />
      </Suspense>
    )}
    <div className="xop-rows xdw-rows" data-xcols={extra.length} data-otab-body={tab}>
      <div className="xdw-heads" aria-hidden="true">
        <span />
        <span>{words.people}</span>
        <span>{words.change}</span>
        {extra.map((h) => <span key={h} className="xdw-extra">{h}</span>)}
      </div>
      <Rows
        rows={rows}
        tab={tab as never}
        x={x}
        titled
        after={(row) => {
          const d = all.find((a) => a.key === row.key)
          return (
            <>
              <span className={`xdw-c ${d?.change.tone ?? ''}`}>{d?.change.tag ?? ''}</span>
              {extra.length > 0 && <span className="xdw-c xdw-extra">{d?.cols[0] ?? ''}</span>}
            </>
          )
        }}
      />
    </div>
    {(tab === 'countries' || tab === 'cities') && <XNote><DbIp label={places.credit} /></XNote>}
    </>
  )
}

/** Pages' reading numbers: how far people scroll, how long they stay, how many pages a visit has. */
function Reading({ x, c }: { x: XCtx; c: DataCtx }) {
  const r = useTab('pages', c, true)
  if (r.state === 'loading') return <div className="xop-sk" aria-busy="true"><i className="sk" /><i className="sk" /><i className="sk" /></div>
  if (r.state === 'error') return <XError title={copy.failed} hint={r.message} onRetry={r.retry} />
  const d = r.data as Table
  return (
    <>
      {d.tops && d.tops.length > 0 && <TopTiles tops={d.tops} x={x} />}
      {d.engage && <XKcsPlain items={d.engage} />}
    </>
  )
}

function Body({ tab, x, c, q }: { tab: Tab; x: XCtx; c: DataCtx; q: string }) {
  if (isPlain(tab)) return <Plain tab={tab} x={x} c={c} q={q} />
  if (tab === 'reading') return <Reading x={x} c={c} />
  if (isPlaceTab(tab)) return <PlacesCard x={x} c={c} tab={tab} onRead={() => undefined} onSay={() => undefined} />
  return <Card tab={tab} x={x} c={c} open q={q} first={25} plain />
}

/** The window's title: a card's tab is called by its tab's name, Google's by Keyword, the rest by the table's own. */
function titleOf(tab: Tab): string {
  if (tab === 'search') return one.tabs.keyword
  if (tab in one.tabs) return one.tabs[tab as keyof typeof one.tabs]
  return copy.sub[tab] ?? tab
}

/** One of Explore's tables in the window; moving to another table starts it afresh (the search text stays with its table). */
export function DetailsWindow(p: { tab: Tab; x: XCtx; c: DataCtx }) {
  return <TableWindow key={p.tab} {...p} />
}

function TableWindow({ tab, x, c }: { tab: Tab; x: XCtx; c: DataCtx }) {
  const [q, setQ] = useState('')
  const close = () => closeDetails(tab)
  // The window's own context: a row tap narrows the page and shuts it; moving to another table stays in it.
  const wx: XCtx = {
    ...x,
    pick: (dim, value) => narrowFrom(tab, toggled(x.filters, dim, value)),
    pickAny: (dim, values) => narrowFrom(tab, toggledAny(x.filters, dim, values)),
    goTo: (to) => setView({ ...detailsAddress(to), xf: x.filters }),
    goWith: (to, dim, value) => setView({ ...detailsAddress(to), xf: [...x.filters.filter((f) => f.dim !== dim), { dim, value }] }),
  }
  const list = isPlain(tab)
  const title = titleOf(tab)
  const sub = rangeWords(x.data.range, todayIn(x.site.timezone || 'UTC'), v2.todayWord)
  const search = searchable(tab) ? { value: q, onChange: setQ, label: words.searchLabel(title) } : null
  return (
    <DetailsShell title={title} sub={sub} onClose={close} search={search} list={list} tab={tab}>
      {x.filters.length > 0 && (
        <p className="xdw-note mk-quiet" data-xdetails-filters>
          {words.filtered(nameOf(x.filters, x.options))}
        </p>
      )}
      <Body tab={tab} x={wx} c={c} q={q} />
    </DetailsShell>
  )
}
