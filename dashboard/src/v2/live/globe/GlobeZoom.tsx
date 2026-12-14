// The three small buttons at the foot right of the map, in either view: zoom in, zoom out, and back to the start.
import { copy } from '../copy'

const icon = (d: string) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

export function GlobeZoom({ onIn, onOut, onHome }: { onIn: () => void; onOut: () => void; onHome: () => void }) {
  return (
    <div className="gzoom">
      <button type="button" aria-label={copy.zoomIn} title={copy.zoomIn} onClick={onIn}>
        {icon('M8 3v10M3 8h10')}
      </button>
      <button type="button" aria-label={copy.zoomOut} title={copy.zoomOut} onClick={onOut}>
        {icon('M3 8h10')}
      </button>
      <button type="button" aria-label={copy.recentre} title={copy.recentre} onClick={onHome}>
        {icon('M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M8 6a2 2 0 1 0 0.01 0')}
      </button>
    </div>
  )
}
