// Explore as one page: the filters on top, four numbers (tap one and the chart shows it), the chart, and four cards with
// tabs. One deep report feeds the numbers, the chart and the cards that read it; the cards that read their own (Google's
// searches, the funnel) ask when their tab is opened.
import { lazy, Suspense, useEffect, useState } from 'react'
import { Boundary } from '../../components/Boundary'
import { useNotes } from '../../features/notes/useNotes'
import { SourceChip } from '../../features/verified/SourceChip'
import { proofFor } from '../../features/verified/model'
import type { Verified } from '../../lib/api'
import { isShared } from '../../lib/me'
import { Waiting } from '../ui/Waiting'
import { XError } from '../ui/XBits'
import { SummaryCards } from '../ui/SummaryCards'
import { copy } from './copy'
import type { XCtx } from './ctx'
import { type DataCtx, usePageReport } from './data/useExplore'
import { mapNumbers, type Num, type NumberKey } from './data/onePage'
import { CARDS, type CardId, type Chosen, type OneTab, placeOf, recall, remember, shownTab, tabsOf } from './onePageCards'
import { OneCard } from './OneCard'
import { TopLine } from './TopLineView'
import type { Tab } from './types'
import { NotesHost } from './views/NotesHost'
import { OneChart } from './views/chartChunk'
import { windowTab } from './detailsOpen'

const DetailsWindow = lazy(() => import('./DetailsWindow').then((m) => ({ default: m.DetailsWindow })))

function Numbers({ nums, on, onPick, verified }: { nums: Num[]; on: NumberKey; onPick: (k: NumberKey) => void; verified?: Verified }) {
  // On a shared link the money says who vouches for it, right where the sum stands.
  const label = (n: Num) => (n.key === 'money' && proofFor(verified, 'revenue') ? <>{n.label}<SourceChip verified={verified} slot="revenue" /></> : n.label)
  return (
    <SummaryCards
      plain
      items={nums.map((n) => ({ key: n.key, data: n.key, icon: n.icon, label: label(n), val: n.val, tag: n.tag, tone: n.tone, on: n.key === on, onClick: () => onPick(n.key) }))}
    />
  )
}

export function OnePage({ x, c, tab, source, onRead }: { x: XCtx; c: DataCtx; tab: Tab; source?: string; onRead: () => void }) {
  const report = usePageReport(c)
  const notes = useNotes(x.site.id, { from: x.query.from, to: x.query.to }, () => undefined)
  const [sheet, setSheet] = useState(false)
  const [number, setNumber] = useState<NumberKey>('people')
  const [chosen, setChosen] = useState<Chosen>(() => recall(c.site.id))
  // The tab an address named: shown over the person's own choice, until they choose.
  const [named, setNamed] = useState<Chosen>({})
  const choose = (card: CardId, t: OneTab) => {
    setNamed((o) => ({ ...o, [card]: undefined }))
    setChosen((o) => {
      const next = { ...o, [card]: t }
      remember(c.site.id, next)
      return next
    })
  }
  // An address that names a card's table (?x=pages) opens that tab, once for each address (the choice is not kept for it).
  const want = placeOf(tab, source)
  const asked = `${tab}|${source ?? ''}`
  const [seen, setSeen] = useState<string | null>(null)
  if (seen !== asked) {
    setSeen(asked)
    setNamed(want ? { [want.card]: want.tab } : {})
  }
  const data = report.state === 'ok' ? report.data : null
  const open = windowTab({ tab, filters: x.filters, source, goal: tab === 'goals' ? x.view.xg : undefined }, x.view.xw)
  useEffect(() => {
    if (data) onRead()
    // Each answer moves the time the page says it was read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])
  const details = open && <Suspense fallback={null}><DetailsWindow tab={open} x={x} c={c} /></Suspense>
  // A site without a visit still opens the table its address names: Answers and AI need no visitors, nor do notes. Both windows
  // stand beside the page, so the first visit changes the page under them and leaves what is open, and what is typed, alone.
  const waiting = data && !x.site.last_event_at && data.current.kpis.visitors === 0 && x.filters.length === 0
  const nums = data ? mapNumbers(data, { money: x.money, off: c.view.compare === 'none' }) : []
  const sel = nums.find((n) => n.key === number) ?? nums[0]
  const page = () => (
    <div className="xop">
      {report.state === 'error' ? (
        <XError title={copy.failed} hint={report.message} onRetry={report.retry} />
      ) : (
        <section className="xop-top">
          <TopLine x={x} report={data} />
          {data ? <Numbers verified={isShared() ? x.site.verified : undefined} nums={nums} on={sel.key} onPick={setNumber} /> : <div className="xop-numsk"><i className="sk" /><i className="sk" /><i className="sk" /><i className="sk" /></div>}
          <div className="xop-chart" data-xchart={sel?.key}>
            {data && sel && (
              <Boundary reset={x}>
                <Suspense fallback={<i className="sk xop-chartsk" />}>
                  <OneChart x={x} report={data} metric={sel.key} notes={notes.notes} />
                </Suspense>
              </Boundary>
            )}
            {!data && <i className="sk xop-chartsk" />}
          </div>
        </section>
      )}
      {report.state !== 'error' && <div className="xcards xop-cards">
        {CARDS.map((card) => {
          const t = shownTab(card.id, { ...chosen, ...(named[card.id] ? { [card.id]: named[card.id] } : {}) }, x.conn.rev)
          return t && tabsOf(card.id, x.conn.rev).length > 0 ? <Boundary key={card.id} reset={x}><OneCard id={card.id} tab={t} report={data} x={x} c={c} onTab={(n) => choose(card.id, n)} /></Boundary> : null
        })}
      </div>}
    </div>
  )
  return (
    <>
      {waiting ? <Waiting site={x.site} /> : page()}
      {details}
      <NotesHost site={x.site} to={x.query.to} notes={notes.notes} onChanged={notes.load} sheet={sheet} setSheet={setSheet} />
    </>
  )
}
