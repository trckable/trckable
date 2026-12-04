import { useEffect, useState } from 'react'
import { type SearchConnection, type SearchProperty, type Site, more } from '../lib/apiMore'
import type { SearchRow } from '../lib/api'
import { words } from '../lib/errors'
import { Row } from '../components/Row'
import { toast } from '../components/Toast'
import { brandOf, brandSuggestions } from './brandSuggest'

const MAX_BRAND = 60
const LOOK_BACK_DAYS = 90
const SEEN_LABEL = 'Searched in Google:'

const day = (d: Date) => d.toISOString().slice(0, 10)

/** The brand name the Brand searches card counts, saved when the field loses focus; names people really search for are offered under it. */
export function BrandRow({ site, conn, connected }: { site: Site; conn: SearchConnection; connected: (r: { connection: SearchConnection; properties?: SearchProperty[] }) => void }) {
  // The site's queries, read once per property; the suggestions are worked out from them as the name changes.
  const [got, setGot] = useState<{ property: string; rows: SearchRow[] | null }>()
  const current = conn.brand ?? ''
  const seen = got && got.property === conn.property ? brandSuggestions(got.rows, site.domain, current) : []

  useEffect(() => {
    if (!conn.property) return
    const ctl = new AbortController()
    const to = new Date()
    const from = new Date(to.getTime() - LOOK_BACK_DAYS * 86_400_000)
    more
      .searchReport(site.id, { from: day(from), to: day(to) }, 'query', ctl.signal)
      .then((r) => setGot({ property: conn.property, rows: r.rows }))
      .catch(() => undefined)
    return () => ctl.abort()
  }, [site.id, conn.property])

  const save = (brand: string) => {
    if (brand === current) return
    more
      .setSearchConsole(site.id, { brand })
      .then(connected)
      .catch((err: unknown) => toast(words(err), 'error'))
  }

  return (
    <Row label="Brand name" hint={`The name people search Google for, to count brand searches. Empty uses ${brandOf(site.domain)}.`}>
      <div className="gsc-brand-box">
        <input
          className="input gsc-brand"
          defaultValue={current}
          key={current}
          maxLength={MAX_BRAND}
          placeholder={brandOf(site.domain)}
          aria-label="Brand name"
          spellCheck={false}
          onBlur={(e) => save(e.target.value.trim())}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        {seen.length > 0 && (
          <div className="gsc-suggest" aria-label={SEEN_LABEL}>
            <span className="faint">{SEEN_LABEL}</span>
            {seen.map((name) => (
              <button key={name} type="button" className="gsc-suggest-name" title={`Use ${name}`} onClick={() => save(name.slice(0, MAX_BRAND))}>
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
    </Row>
  )
}
