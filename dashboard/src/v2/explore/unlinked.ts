// Payments that came in but could not be tied to any visit: the tables that say where money came from have nothing to
// list then, and "no payments" would be wrong. One rule, for every table that reads the linked payments.
import type { Report } from '../../lib/api'
import { can } from '../../lib/permissions'
import { copy } from './copy'
import type { XCtx } from './ctx'

/** How many payments the period had when none of them is linked to a visit; 0 when one is, or when there were none. */
export function unlinkedOf(r: Report | null | undefined): number {
  const m = r?.current.money
  if (!m || m.payments === 0 || m.unattributed !== m.revenue) return 0
  return Object.values(r.current.revenue_dims ?? {}).some((rows) => rows && rows.length > 0) ? 0 : m.payments
}

/** What an empty table says about them: how many, why, and the way to the setup for whoever may change it. Null when that is not why it is empty. */
export function unlinkedWords(r: Report | null | undefined, x: XCtx): { title: string; hint: string; action: { label: string; run: () => void } | null } | null {
  const n = unlinkedOf(r)
  if (n === 0) return null
  const may = can('payment.manage')
  return { title: copy.unlinked(n), hint: may ? copy.unlinkedHint : '', action: may ? { label: copy.unlinkedHow, run: () => x.connect('rev') } : null }
}
