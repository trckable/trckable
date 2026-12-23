// An empty table of linked payments: says so when payments came in unlinked, else what the table always said.
import type { ReactNode } from 'react'
import type { Report } from '../../../../lib/api'
import { XEmpty } from '../../../ui/XBits'
import type { XCtx } from '../../ctx'
import { unlinkedWords } from '../../unlinked'

export function NoSales({ x, report, children }: { x: XCtx; report: Report; children: ReactNode }) {
  const w = unlinkedWords(report, x)
  if (!w) return children
  return (
    <XEmpty title={w.title} hint={w.hint}>
      {w.action && (
        <button type="button" className="xb" onClick={w.action.run}>
          {w.action.label}
        </button>
      )}
    </XEmpty>
  )
}
