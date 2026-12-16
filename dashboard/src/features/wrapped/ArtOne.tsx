// The art of the first four slides, drawn from the year's own numbers: the ghost, a calendar page, the year's people
// as dots, and the year's line with its best day pinned.
import { GHOST, LINE } from '../../brand/logo'
import { dateFmt, weekdayName } from '../../lib/format'
import { tag } from '../../i18n'
import { fmtDay } from '../../lib/dates'
import { linePoints, monthly, pageOf, pathOf, scatter, stackDots, U } from './art'
import type { Facts } from './model'

const sq = `0 0 ${U} ${U}`

export function GhostArt() {
  return (
    <svg className="wr-svg" viewBox={sq} aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <circle key={i} className="wr-ring" cx="200" cy="215" r={90 + i * 48} style={{ '--i': i } as React.CSSProperties} />
      ))}
      <g className="wr-float">
        <g transform="translate(40 52) scale(5)">
          <path d={GHOST} className="wr-ghost-body" />
          <circle cx="25.5" cy="29" r="3.6" className="wr-ghost-eye" />
          <circle cx="38.5" cy="29" r="3.6" className="wr-ghost-eye" />
          <path d={LINE} className="wr-ghost-line" fill="none" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  )
}

/** An oversized calendar page that flips to the day: the day number giant, in green. */
export function CalendarArt({ f }: { f: Facts }) {
  const day = f.src.start ?? ''
  const month = (d: string) => dateFmt(tag ?? 'en-US', { month: 'long', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'))
  const page = pageOf(day, month, weekdayName)
  const before = Math.max(1, Number(page.num) - 1)
  return (
    <div className="wr-sq wr-cal" role="img" aria-label={fmtDay(day, { weekday: true })}>
      <i className="wr-cal-ring l" />
      <i className="wr-cal-ring r" />
      <div className="wr-cal-card">
        <div className="wr-cal-top">{page.month}</div>
        <div className="wr-cal-body">
          <b className="wr-cal-old">{before}</b>
          <b className="wr-cal-num">{page.num}</b>
          <span>{page.weekday}</span>
        </div>
      </div>
    </div>
  )
}

/** A dot for each ~N people, falling into twelve columns: the shape of the year by month. */
export function DotsArt({ f }: { f: Facts }) {
  const dots = stackDots(monthly(f.src.series, f.src.year))
  return (
    <svg className="wr-svg" viewBox={sq} aria-hidden="true">
      {dots.map((d, i) => (
        <circle key={i} className="wr-d" cx={d.x} cy={d.y} r="3.6" style={{ '--dx': `${(scatter(i) - 0.5) * 360}px`, '--dy': `${-(60 + scatter(i, 1) * 300)}px`, '--n': i, opacity: d.m % 2 ? 0.72 : 1 } as React.CSSProperties} />
      ))}
    </svg>
  )
}

/** The year's line, drawn in; a glowing pin drops on the best day and pulses; a tag says how many. */
export function PinArt({ f, draw }: { f: Facts; draw: boolean }) {
  const values = f.spark?.values ?? []
  const pts = linePoints(values)
  const at = f.spark?.at ?? -1
  const pin = pts[at]
  const line = pathOf(pts)
  const tagX = pin ? Math.min(U - 70, Math.max(70, pin[0])) : 0
  return (
    <svg className="wr-svg" viewBox={sq} aria-hidden="true">
      <path d={`${line}L376,340L24,340Z`} className="wr-area" />
      <path d={line} className={draw ? 'wr-curve draw' : 'wr-curve'} pathLength={1} fill="none" />
      {pin && (
        <g transform={`translate(${pin[0].toFixed(1)} ${pin[1].toFixed(1)})`}>
          <g className="wr-pin">
            <circle className="wr-pulse" r="10" />
            <circle className="wr-pin-dot" r="8" />
            <g transform={`translate(${(tagX - pin[0]).toFixed(1)} -50)`}>
              <rect x="-58" y="-17" width="116" height="30" rx="15" className="wr-tag" />
              <text textAnchor="middle" y="4" className="wr-tag-text">
                {f.lines[0]}
              </text>
            </g>
          </g>
        </g>
      )}
    </svg>
  )
}
