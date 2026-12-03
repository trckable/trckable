import { type SearchConnection, type SearchProperty, type Site, more } from '../lib/apiMore'
import { words } from '../lib/errors'
import { Row } from '../components/Row'
import { toast } from '../components/Toast'

const MAX_BRAND = 60

/** The name the brand searches card looks for when none is set: the domain's first label, without www. (the server's own rule) */
const brandOf = (domain: string) => domain.toLowerCase().replace(/^www\./, '').split(/[.:/]/)[0]

/** The brand name the Brand searches card counts, saved when the field loses focus. */
export function BrandRow({ site, conn, connected }: { site: Site; conn: SearchConnection; connected: (r: { connection: SearchConnection; properties?: SearchProperty[] }) => void }) {
  return (
    <Row label="Brand name" hint={`The name people search Google for, to count brand searches. Empty uses ${brandOf(site.domain)}.`}>
      <input
        className="input gsc-brand"
        defaultValue={conn.brand ?? ''}
        key={conn.brand ?? ''}
        maxLength={MAX_BRAND}
        placeholder={brandOf(site.domain)}
        aria-label="Brand name"
        spellCheck={false}
        onBlur={(e) => {
          const brand = e.target.value.trim()
          if (brand === (conn.brand ?? '')) return
          more
            .setSearchConsole(site.id, { brand })
            .then(connected)
            .catch((err: unknown) => toast(words(err), 'error'))
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </Row>
  )
}
