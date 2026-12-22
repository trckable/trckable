// A visitor's journey over the page, from a row of the payments or the customers. Its own chunk.
import { lazy, Suspense } from 'react'
import type { ReportQuery } from '../../../../lib/api'
import type { XCtx } from '../../ctx'
import { openThing } from '../../thing'

const JourneyDialog = lazy(() => import('../../../../features/journey/JourneyDialog').then((m) => ({ default: m.JourneyDialog })))

export function JourneyOf({ x, query, visitor, onClose }: { x: XCtx; query: ReportQuery; visitor: string; onClose: () => void }) {
  return (
    <Suspense fallback={null}>
      <JourneyDialog
        site={x.site}
        visitor={visitor}
        query={query}
        onClose={onClose}
        onFilter={(thing, at) => {
          onClose()
          openThing(thing, { visit: { at, tz: x.site.timezone } })
        }}
      />
    </Suspense>
  )
}
