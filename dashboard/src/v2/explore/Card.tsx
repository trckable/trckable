// A table's card: read as it comes into view, with Peek's "Why?" on it. The details window shows one.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { fmtInt } from '../../lib/format'
import { isShared } from '../../lib/me'
import { useV2Extras } from '../slots'
import { copy } from './copy'
import type { XCtx } from './ctx'
import { useTab, type DataCtx, type TabData } from './data/useExplore'
import { SectionBody } from './SectionBody'
import { HOSTED } from './sections'
import type { Paths as PathsModel, Row, Search as SearchModel, Tab, Table } from './types'
import { XKcsPlain } from '../ui/XKcs'
import { PathsTiles } from './views/Paths'
import { TopTiles } from './views/TopTiles'
import { TAB_ICONS } from './tabIcons'
import { biggestMover, whyContext } from './whyLine'

const plainHead = (why: ReactNode) => (why ? <h3 className="xcp-h xcp-plain">{why}</h3> : null)

/** A table with only the rows whose name has what was typed; Google's has two lists, its searches and its pages. */
function found(tab: Tab, d: TabData, q: string): TabData {
  const w = q.trim().toLowerCase()
  const has = (r: { name: string; title?: string }) => `${r.name} ${r.title ?? ''}`.toLowerCase().includes(w)
  if (tab === 'search') {
    const s = d as SearchModel
    return { ...s, queries: s.queries.filter(has), pages: s.pages.filter(has) }
  }
  const rows = (d as Table).rows
  return Array.isArray(rows) ? Object.assign({}, d, { rows: rows.filter(has) }) : d
}

/** Tables that already are cards with their own headings. */
const BARE: Tab[] = ['goals', 'funnels', 'speed', 'search', 'ai', 'sales']
/** Charts and long rows that need the whole width. */
const WIDE: Tab[] = ['pages', 'paths', 'devices', 'sources', 'earners', 'highlights', 'overtime', 'hours', 'revmap', 'people', 'flow', 'vsale', 'retention', 'toconvert', 'networks', 'mentions', 'answers', 'payments', 'customers']
const ROWS = 5

/** A table's card; the details window shows one with the rows it was asked to find (q), as many as it has room for (first), and no title of its own (plain: the window has one). */
export function Card({ tab, x, c, open, q, first = ROWS, plain }: { tab: Tab; x: XCtx; c: DataCtx; open: boolean; q?: string; first?: number; plain?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(open)
  const [n, setN] = useState(first)
  const got = useTab(tab, c, seen && !HOSTED.includes(tab))
  const r = q && got.state === 'ok' ? { ...got, data: found(tab, got.data, q) } : got
  const ok = r.state === 'ok'
  useEffect(() => {
    const el = box.current
    if (!el || seen) return
    const io = new IntersectionObserver((e) => e.some((i) => i.isIntersecting) && setSeen(true), { rootMargin: '400px' })
    io.observe(el)
    return () => io.disconnect()
  }, [seen])
  const bare = BARE.includes(tab)
  const { askPeekNow } = useV2Extras()
  // Peek's "Why?": a short question, since Peek already knows the page, the period and the filters, with the card's own numbers beside it; once the card has answered, where the build has Peek. The card's biggest mover shows at once, before any answer. A card with nothing in it hides it in the CSS.
  const canAsk = askPeekNow && !isShared() && (ok || (seen && HOSTED.includes(tab)))
  const [asked, setAsked] = useState(false)
  const rows = ok ? ((r.data as { rows?: Row[] }).rows ?? []) : []
  const ask = () => {
    if (!asked && askPeekNow) askPeekNow(copy.cardAsk(copy.sub[tab]), whyContext(rows, { metric: 'visitors', period: `${x.query.from} to ${x.query.to}`, compare: x.view.compare }))
    setAsked(!asked)
  }
  const why = canAsk && (
    <button type="button" className="xcp-why" data-ask-peek="1" aria-expanded={asked} onClick={ask}>
      <Sparkles size={13} strokeWidth={1.9} aria-hidden="true" />
      {copy.cardWhy}
    </button>
  )
  const mover = biggestMover(rows)
  const strip = canAsk && asked && rows.length > 0 && (
    <p className="xcp-line" data-why-line="1">
      {mover ? (mover.delta > 0 ? copy.whyRose : copy.whyFell)(mover.name === '/' ? copy.homePage : mover.name, fmtInt(mover.before), fmtInt(mover.now), `${mover.delta > 0 ? '+' : '−'}${fmtInt(Math.abs(mover.delta))}`) : copy.whyNone}
    </p>
  )
  const Ico = TAB_ICONS[tab]
  const cx: XCtx = { ...x, slim: true, tabName: copy.sub[tab], limit: bare ? x.limit : n, showAll: bare ? x.showAll : () => setN(9999) }
  // The details window names the table itself: a plain card keeps only Peek's question.
  const title = Ico ? <span className="xcp-t"><i className="xcp-chip"><Ico size={14} aria-hidden="true" /></i>{copy.sub[tab]}</span> : copy.sub[tab]
  const head = plain ? plainHead(why) : !bare && <h3 className="xcp-h">{title}{why}</h3>
  const lead = ok && !bare ? (r.data as Table) : null
  return (
    <>
    {lead?.tops && lead.tops.length > 0 && <TopTiles tops={lead.tops} x={x} />}
    {lead?.engage && <XKcsPlain items={lead.engage} />}
    {tab === 'paths' && ok && <PathsTiles d={r.data as unknown as PathsModel} />}
    <section ref={box} id={`xc-${tab}`} data-xcard={tab} className={`${bare ? 'xcp-bare' : 'xcp'}${bare || WIDE.includes(tab) ? ' wide' : ''}${seen ? ' xcp-in' : ''}`}>
      {head}
      {strip}
      {seen ? <div className="xcp-b"><SectionBody tab={tab} x={cx} r={r} still /></div> : <div className="xcp-wait" />}
      {bare && why && <div className="xcp-foot">{why}</div>}
      {bare && strip}
    </section>
    </>
  )
}
