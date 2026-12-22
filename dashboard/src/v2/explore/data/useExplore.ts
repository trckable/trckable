// What the panel reads: one section's answer for the site, period and filters, and what the menus need around it (what
// is connected, the values a filter can take, the saved views). From the API (in development a fixture answers it:
// dev/fixture).
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Filter, Report, Site } from '../../../lib/api'
import type { Range } from '../../../lib/dates'
import type { ViewState } from '../../../lib/url'
import { keyOf } from '../filters'
import type { Connected, FilterDim, Option, SavedView, Tab, Tabs } from '../types'
import { loadMeta, loadPage, loadTab, removeView, saveView } from './real'
import { useLoad, type Loaded } from './useLoad'

export interface DataCtx {
  site: Site
  range: Range
  view: ViewState
  filters: Filter[]
  /** Writes an amount in the site's currency; absent where revenue is not shown. */
  money?: (minor: number) => string
}

export type TabData = Tabs[Tab]

const keyFor = (tab: string, c: DataCtx) =>
  [c.site.id, c.range.from, c.range.to, c.view.compare, c.view.cfrom, c.view.cto, c.view.test, keyOf(c.filters), (c.view.funnel ?? []).map((s) => s.kind + s.value).join(','), tab].join('|')

export function useTab(tab: Tab, c: DataCtx, on: boolean): Loaded<TabData> {
  const key = keyFor(tab, c)
  return useLoad<TabData>(
    key,
    (signal, soon) => loadTab(tab, c, signal, soon),
    on,
  )
}

/** The one page's report: asked once for the numbers, the chart and the cards that read it. */
export function usePageReport(c: DataCtx): Loaded<Report> {
  return useLoad<Report>(keyFor('page', c), (signal) => loadPage(c, signal), true)
}

export interface Meta {
  connected: Connected
  options: Partial<Record<FilterDim, Option[]>>
  views: SavedView[]
}

const NONE: Meta = { connected: { rev: true, search: true, goals: true }, options: {}, views: [] }

export function useMeta(c: DataCtx, on: boolean) {
  const [meta, setMeta] = useState<{ key: string; m: Meta } | null>(null)
  const [round, setRound] = useState(0)
  const key = [c.site.id, c.range.from, c.range.to, round].join('|')
  useEffect(() => {
    if (!on) return
    let live = true
    loadMeta(c).then(
      (m) => live && setMeta({ key, m }),
      () => live && setMeta({ key, m: NONE }),
    )
    return () => {
      live = false
    }
    // The key says what the read depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, on])
  const m = meta?.key === key ? meta.m : null
  const views = useMemo(() => m?.views ?? [], [m])
  const save = useCallback(
    (v: SavedView) => void saveView(c.site.id, c.view, v).then(() => setRound((n) => n + 1)),
    [c.site.id, c.view],
  )
  const drop = useCallback((i: number) => void removeView(c.site.id, views[i]).then(() => setRound((n) => n + 1)), [c.site.id, views])
  return { meta: m ? { ...m, views } : { ...NONE, views, connected: { rev: false, search: false, goals: true } }, ready: !!m, save, drop }
}
