// The top line: one plain sentence over the numbers about the change most worth knowing, and one action that opens the
// place that shows it. It holds its room while it is read, and keeps it when nothing is worth saying, so the numbers
// never move.
import type { Report } from '../../lib/api'
import { setView } from '../../lib/url'
import type { XCtx } from './ctx'
import { detailsAddress } from './detailsOpen'
import { copy } from './topLineCopy'
import { canSpeak, useTopLine } from './topLineRead'
import type { TopFinding } from './topLine'
import './topLine.css'

export function TopLine({ x, report }: { x: XCtx; report: Report | null }) {
  const found = useTopLine(x, report)
  if (!canSpeak(x, report)) return null
  const go = (f: TopFinding) => (f.open.to === 'funnel' ? setView(detailsAddress('funnels')) : x.pick(f.open.dim, f.open.value))
  return (
    <p className="xtl" data-xtl={found ? found.kind : 'none'}>
      {found && (
        <>
          <span className="xtl-t" title={found.text}>{found.text}</span>
          <button type="button" className="xtl-go" onClick={() => go(found)}>{copy.see}</button>
        </>
      )}
    </p>
  )
}
