// The art of the last four slides: the top source on a map with its country lit, the milestone medallions, the title's
// seal, and the year's ribbon.
import { Blocks, Globe, Rocket, Search, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { calm, centerOf, mapPaths, sealPath, U, linePoints, pathOf, RIBBON } from './art'
import { ICON } from '../milestones/icons'
import type { Facts } from './model'
import type { TitleId } from './types'

export const TITLE_ICON: Record<TitleId, LucideIcon> = { fast_grower: Rocket, global_reach: Globe, search_favorite: Search, steady_builder: Blocks }

/** The source's own icon when the server has one, else its first letter, in a big tile. */
function Tile({ host }: { host: string }) {
  const [broken, setBroken] = useState(false)
  return (
    <div className="wr-src">
      <span aria-hidden="true">{host.replace(/^www\./, '').charAt(0).toUpperCase()}</span>
      {!broken && <img src={`/api/v1/referrer-icons/${encodeURIComponent(host)}`} alt="" onError={() => setBroken(true)} />}
    </div>
  )
}

export function SourcesArt({ f }: { f: Facts }) {
  const code = f.src.country?.toUpperCase()
  const mid = code ? centerOf(code) : null
  return (
    <div className="wr-sq wr-map">
      {f.src.source && <Tile host={f.src.source} />}
      <svg viewBox="0 0 1000 396" aria-hidden="true">
        <g transform="translate(0 -12)">
          {mapPaths().map(([c, d]) => (
            <path key={c} d={d} className={c === code ? 'wr-land lit' : 'wr-land'} />
          ))}
          {mid && (
            <>
              <circle className="wr-pulse" cx={mid[0]} cy={mid[1] + 12} r="12" />
              <circle className="wr-pin-dot" cx={mid[0]} cy={mid[1] + 12} r="9" />
            </>
          )}
        </g>
      </svg>
    </div>
  )
}

export function MedalsArt({ f }: { f: Facts }) {
  return (
    <ul className="wr-sq wr-meds" style={{ '--cols': Math.min(3, f.badges.length) } as React.CSSProperties}>
      {f.badges.map((b, i) => {
        const I = ICON[b.kind]
        return (
          <li key={b.id} style={{ '--i': i } as React.CSSProperties}>
            <span className="wr-med">
              <I strokeWidth={1.6} aria-hidden="true" />
            </span>
            <b>{b.text}</b>
            <small>{b.day}</small>
          </li>
        )
      })}
    </ul>
  )
}

/** The title's stamp: a green seal with its icon, stamped on after the reel lands. */
export function SealArt({ f }: { f: Facts }) {
  const I = TITLE_ICON[f.src.title ?? 'steady_builder']
  return (
    <svg className="wr-svg" viewBox={`0 0 ${U} ${U}`} aria-hidden="true">
      <g className="wr-stamp">
        <path d={sealPath(200, 200, 168, 150)} className="wr-seal" />
        <circle cx="200" cy="200" r="126" className="wr-seal-ring" />
        <g transform="translate(144 144) scale(4.67)">
          <I size={24} strokeWidth={1.6} className="wr-seal-icon" />
        </g>
      </g>
    </svg>
  )
}

/** The year's line as a bright ribbon across the whole card. */
export function Ribbon({ f, draw }: { f: Facts; draw: boolean }) {
  const d = pathOf(linePoints(calm(f.spark?.values ?? []), RIBBON.top, RIBBON.bottom))
  return (
    <svg className="wr-ribbon" viewBox={`0 0 ${U} ${U}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={d} className={draw ? 'wr-rib draw' : 'wr-rib'} pathLength={1} fill="none" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

