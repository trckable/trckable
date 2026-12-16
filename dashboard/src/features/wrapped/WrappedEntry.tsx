// The way in: a small chip in the header, only in December and January, for a site with a year to look back on. It can
// be put away for the site and year. It sits beside the other header buttons and replaces none of them.
import { Sparkles, X } from 'lucide-react'
import { Suspense, lazy, useEffect, useState } from 'react'
import type { Site } from '../../lib/api'
import { isShared } from '../../lib/me'
import { copy } from './copy'
import { readWrapped, type Wrapped } from './types'
import { dismiss, dismissed, wrappedYear } from './when'
import './Wrapped.css'

const Dialog = lazy(() => import('./Wrapped'))

export function WrappedEntry({ site, now }: { site: Site; now?: Date }) {
  const year = isShared() ? null : wrappedYear(now)
  const [data, setData] = useState<Wrapped | null>(null)
  const [open, setOpen] = useState(false)
  const [away, setAway] = useState(() => year !== null && dismissed(site.id, year))
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- another site: its own year is read below, the old one must not linger
    setData(null)
    setAway(year !== null && dismissed(site.id, year))
    if (year === null) return
    let live = true
    readWrapped(site.id, year)
      .then((w) => live && w.available && setData(w))
      .catch(() => {}) // no story: no chip
    return () => {
      live = false
    }
  }, [site.id, year])
  if (year === null || away || !data) return null
  const label = copy.entry(year)
  return (
    <>
      <span className="wr-chip">
        <button type="button" className="mk-chip" title={label} onClick={() => setOpen(true)}>
          <Sparkles size={15} strokeWidth={1.75} aria-hidden="true" />
          <span className="wr-chip-text">{label}</span>
        </button>
        <button
          type="button"
          className="wr-chip-x"
          aria-label={copy.entryHide}
          title={copy.entryHide}
          onClick={() => {
            dismiss(site.id, year)
            setAway(true)
          }}
        >
          <X size={12} strokeWidth={2} aria-hidden="true" />
        </button>
      </span>
      {open && (
        <Suspense fallback={null}>
          <Dialog site={site} data={data} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  )
}
