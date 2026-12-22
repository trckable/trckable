// A section as one page: all its tables as cards, read as they come into view, so nothing hides behind a tab.
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { fmtInt } from '../../lib/format'
import { whenIdle } from '../../lib/lazyLoad'
import { isShared } from '../../lib/me'
import { useV2Extras } from '../slots'
import { copy } from './copy'
import type { XCtx } from './ctx'
import { readAhead, useTab, type DataCtx, type TabData } from './data/useExplore'
import { SectionBody } from './SectionBody'
import { isPlaceTab, PlacesCard } from './views/Places'
import { HOSTED, onPageWith, relatedTo, TABS } from './sections'
import type { Paths as PathsModel, Row, Section, Tab, Table } from './types'
import { XKcsPlain } from '../ui/XKcs'
import { PathsTiles } from './views/Paths'
import { TopTiles } from './views/TopTiles'
import { TAB_ICONS } from './tabIcons'
import { biggestMover, whyContext } from './whyLine'

const plainHead = (why: ReactNode) => (why ? <h3 className="xcp-h xcp-plain">{why}</h3> : null)

/** A table with only the rows whose name has what was typed. */
function found(d: TabData, q: string): TabData {
  const rows = (d as Table).rows
  if (!Array.isArray(rows)) return d
  const w = q.trim().toLowerCase()
  return Object.assign({}, d, { rows: rows.filter((r) => `${r.name} ${r.title ?? ''}`.toLowerCase().includes(w)) })
}

/** Tables that already are cards with their own headings. */
const BARE: Tab[] = ['changed', 'overview', 'goals', 'funnels', 'speed', 'search', 'ai', 'sales']
/** Charts and long rows that need the whole width. */
const WIDE: Tab[] = ['pages', 'paths', 'devices', 'sources', 'earners', 'highlights', 'overtime', 'hours', 'revmap', 'people', 'flow', 'vsale', 'retention', 'toconvert', 'networks', 'mentions', 'answers', 'payments', 'customers']
const ROWS = 5

/** A table's card; the details window shows one with the rows it was asked to find (q), as many as it has room for (first), and no title of its own (plain: the window has one). */
export function Card({ tab, x, c, open, onRead, onSay, q, first = ROWS, plain }: { tab: Tab; x: XCtx; c: DataCtx; open: boolean; onRead: () => void; onSay: (s: string | null) => void; q?: string; first?: number; plain?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(open)
  const [n, setN] = useState(first)
  const got = useTab(tab, c, seen && !HOSTED.includes(tab))
  const r = q && got.state === 'ok' ? { ...got, data: found(got.data, q) } : got
  const ok = r.state === 'ok'
  const said = ok ? ((r.data as { say?: string | null }).say ?? null) : null
  useEffect(() => {
    if (ok && tab !== 'quality' && tab !== 'networks') onSay(said)
    // The section's one line, from the table that has one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [said, ok])
  useEffect(() => {
    if (seen || HOSTED.includes(tab)) onRead()
    // Each answer moves the time the page says it was read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ok, seen])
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

/** The soft light under the pointer: the card it is on takes the place. */
function glow(e: PointerEvent<HTMLDivElement>) {
  const card = (e.target as Element).closest<HTMLElement>('.xcp,.xcards .xfade>.x2>div')
  if (!card) return
  const r = card.getBoundingClientRect()
  card.style.setProperty('--mx', `${e.clientX - r.left}px`)
  card.style.setProperty('--my', `${e.clientY - r.top}px`)
}

/** The tables of the page the address names: Sources shows one of its two, Goals & sales the page the table is on, the rest every table. */
function pageTabs(section: Section, tab: Tab, tabs: Tab[]): Tab[] {
  if (section === 'sources') return tabs.filter((t) => t === (tab === 'utm' ? 'utm' : 'sources'))
  if (section === 'goals') return tabs.filter((t) => onPageWith(tab).includes(t))
  return tabs
}

export function SectionPage({ section, tab, x, c, onRead }: { section: Section; tab: Tab; x: XCtx; c: DataCtx; onRead: () => void }) {
  const tabs = TABS[section]
  // Sources is two views, one at a time: the table of sources, or the campaigns. Goals & sales is four pages, one at a time.
  const shown = pageTabs(section, tab, tabs)
  const first = section === 'goals' ? shown[0] : tabs[0]
  // The places tables are one card, with a switch between them: it stands where the first of them would.
  const cards = shown.filter((t, i) => !isPlaceTab(t) || shown.findIndex(isPlaceTab) === i)
  const [say, setSay] = useState<string | null>(null)
  // The way on stands under the cards: drawn once the first has answered, so it does not slide down as they fill.
  const [answered, setAnswered] = useState<Section | null>(null)
  useEffect(() => {
    if (scrollY > 0 && tab === first) scrollTo({ top: 0 })
    // A new section, or a new page of one, starts from its top.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, first])
  useEffect(() => {
    if (tab === first) return
    // The table the address names, each time it names another; after a move from Live has put the page at its top.
    const f = requestAnimationFrame(() => {
      // The page's own window only: scrollIntoView would also move a page this one is embedded in.
      const el = document.getElementById(`xc-${isPlaceTab(tab) ? 'places' : tab}`)
      if (el) scrollTo({ top: Math.max(0, scrollY + el.getBoundingClientRect().top - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0)) })
    })
    return () => cancelAnimationFrame(f)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])
  // Once the first card has its answer, the next two read theirs while the browser is idle; they still draw when they come into view.
  useEffect(() => {
    if (answered !== section) return
    return whenIdle(() => cards.slice(1, 3).forEach((t) => !isPlaceTab(t) && !HOSTED.includes(t) && readAhead(t, c)))
    // The cards are the section's; the context is read when the idle moment comes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answered, section])
  return (
    <>
      {say && <p className="xchg-say xsay-page">{say}</p>}
      <div className="xcards" key={`${section}:${first}`} onPointerMove={glow}>
        {cards.map((t, i) => {
          const read = (s: string | null) => { setAnswered(section); if (s) setSay(s) }
          return isPlaceTab(t) ? <PlacesCard key="places" x={x} c={c} tab={tab} onRead={onRead} onSay={read} /> : <Card key={t} tab={t} x={x} c={c} open={i === 0 || t === tab} onRead={onRead} onSay={read} />
        })}
      </div>
      {answered === section && <nav className="xnext" aria-label={copy.keepGoing}>
        {relatedTo(section).map((s) => (
          <button key={s} type="button" className="xb" data-xnext={s} onClick={() => x.goTo(TABS[s][0])}>
            {copy.names[s][0]} {'›'}
          </button>
        ))}
      </nav>}
    </>
  )
}
