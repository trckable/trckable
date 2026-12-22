// The Customers tab of the Goals card: the five who paid most in the period, their total on the right. A tap opens that
// customer (the same sheet the full list opens), never a filter. Read when the tab is opened: one request.
import { lazy, Suspense, useState } from 'react'
import { extrasApi, type Customer } from '../../features/extras/extrasApi'
import { nameOf } from '../../lib/visitor'
import { XError } from '../ui/XBits'
import { copy } from './copy'
import type { XCtx } from './ctx'
import { customerRows, CARD_ROWS } from './data/onePage'
import { useLoad } from './data/useLoad'
import { copy as words } from './onePageCopy'
import { Empty, Rows, Skeleton } from './OneBits'
import { buyerName } from './views/hosted/customerModel'

const CustomerSheet = lazy(() => import('./views/hosted/CustomerSheet'))
const JourneyOf = lazy(() => import('./views/hosted/JourneyOf').then((m) => ({ default: m.JourneyOf })))

const whoOf = (c: Customer) => buyerName(c, nameOf, copy.pay)

export function CustomersTab({ x }: { x: XCtx }) {
  const q = x.query
  const [open, setOpen] = useState<Customer | null>(null)
  const [visitor, setVisitor] = useState<string | null>(null)
  const key = `cust-card|${x.site.id}|${q.from}|${q.to}|${q.attr ?? ''}|${q.testPayments ? 'test' : ''}|${JSON.stringify(q.filters ?? [])}`
  const r = useLoad(key, () => extrasApi.customers(x.site.id, q, 0, CARD_ROWS), true)
  if (r.state === 'loading') return <Skeleton />
  if (r.state === 'error') return <XError title={copy.pay.failed} hint={r.message} onRetry={r.retry} />
  const rows = customerRows(r.data.customers, x.money, whoOf)
  if (rows.length === 0) return <Empty text={words.none.customers} />
  return (
    <>
      <Rows rows={rows} tab="customers" x={x} open={(row) => setOpen(r.data.customers.find((c) => c.id === row.key) ?? null)} />
      <Suspense fallback={null}>
        {open && <CustomerSheet x={x} query={q} c={open} onClose={() => setOpen(null)} onJourney={(v) => { setOpen(null); setVisitor(v) }} />}
        {visitor && <JourneyOf x={x} query={q} visitor={visitor} onClose={() => setVisitor(null)} />}
      </Suspense>
    </>
  )
}
