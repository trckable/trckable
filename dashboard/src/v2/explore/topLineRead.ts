// What the top line reads, and only when it can speak: the server's insights for the period and, for a period that is
// over, the funnel's steps now and in the period before. One read, started after the page has drawn. Nothing is asked
// where the line is never shown: with a filter on (insights and funnel ignore it), a comparison other than the period
// before (the insights tell against that one), no earlier period or a thin one, and on a shared link (it has no
// endpoint for either, so it has nothing to say that its report does not already show).
import { useEffect, useMemo, useState } from 'react'
import type { FunnelResult, Report } from '../../lib/api'
import { more } from '../../lib/apiMore'
import { baseEnough } from '../../lib/thin'
import { extrasApi, type Insight } from '../../features/extras/extrasApi'
import { isShared } from '../../lib/me'
import { useLoad } from './data/useLoad'
import { stepsOf } from './data/mapSections'
import type { XCtx } from './ctx'
import { running, topLine, type TopFinding } from './topLine'

/** Whether the page could say a line at all, from what it already knows (the report, the filters, the comparison). */
export const canSpeak = (x: Pick<XCtx, 'filters' | 'view'>, report: Report | null): boolean =>
  !isShared() && x.filters.length === 0 && x.view.compare === 'previous' && (!report || (!!report.previous && baseEnough(report.previous.kpis.visitors)))

type Read = { insights: Insight[]; funnel?: { now: FunnelResult[]; before: FunnelResult[] } }

async function read(x: XCtx, report: Report, over: boolean): Promise<Read> {
  const found = extrasApi.insights(x.site.id, x.query).then((d) => d.insights ?? [])
  if (!over) return { insights: await found }
  const steps = stepsOf(x.view.funnel, report.current.dims.entry_page ?? [], (report.current.goals ?? [])[0], !!report.current.money)
  const q = { ...x.query, compare: undefined }
  const was = { ...q, from: report.previous_from ?? report.from, to: report.previous_to ?? report.to }
  // A funnel that cannot be read is no reason to lose the insights.
  const funnel = steps.length < 2 ? Promise.resolve(undefined) : Promise.all([more.funnel(x.site.id, q, steps), more.funnel(x.site.id, was, steps)]).then(([a, b]) => ({ now: a.steps, before: b.steps }), () => undefined)
  const [insights, f] = await Promise.all([found, funnel])
  return { insights, funnel: f }
}

/** `undefined` while it is not known, `null` when nothing is worth saying. */
export function useTopLine(x: XCtx, report: Report | null): TopFinding | null | undefined {
  const speak = report !== null && canSpeak(x, report)
  // After the page has drawn: its numbers and chart first.
  const [late, setLate] = useState(false)
  useEffect(() => {
    if (!speak) return
    const id = window.setTimeout(() => setLate(true), 150)
    return () => window.clearTimeout(id)
  }, [speak, report])
  // The moment the page was read: with the report's zone it says whether the period still runs.
  const [stamp, setStamp] = useState({ of: report, at: new Date() })
  if (stamp.of !== report) setStamp({ of: report, at: new Date() })
  const now = stamp.at
  const over = !!report && !running(report, now)
  const key = `top|${x.site.id}|${x.query.from}|${x.query.to}|${x.query.attr ?? ''}|${x.query.testPayments ? 'test' : ''}|${(x.view.funnel ?? []).map((s) => s.kind + s.value).join(',')}|${over}`
  const got = useLoad<Read>(key, () => read(x, report as Report, over), speak && late)
  const paid = !!report?.current.money && !!x.data.money
  return useMemo(() => {
    if (!speak) return null
    if (got.state === 'error') return null
    if (got.state === 'loading') return undefined
    // Money is told only where the page shows it.
    const insights = paid ? got.data.insights : got.data.insights.filter((i) => i.kind !== 'top_revenue')
    return topLine({ report: report ?? undefined, insights, funnel: got.data.funnel, filtered: x.filters.length > 0, now, money: x.money })
  }, [speak, got, paid, report, now, x.filters.length, x.money])
}
