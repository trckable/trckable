// One slide, drawn from its facts: the same words and numbers the picture for sharing carries.
import { useEffect, useState } from 'react'
import { fmtInt } from '../../lib/format'
import { reducedMotion, useCountUp } from '../../lib/motion'
import { Flag } from '../../v2/ui/Flag'
import { ICON } from '../milestones/icons'
import { Confetti } from './Confetti'
import type { Facts } from './model'

/** The year's line, drawn from January to today; the best day is a dot on it. */
export function Spark({ values, at, draw }: { values: number[]; at: number; draw: boolean }) {
  const max = Math.max(1, ...values)
  const n = Math.max(1, values.length - 1)
  const pt = (i: number) => `${((i / n) * 100).toFixed(2)},${(36 - (values[i] / max) * 32).toFixed(2)}`
  const d = values.map((_, i) => (i === 0 ? 'M' : 'L') + pt(i)).join(' ')
  const dot = at >= 0 && at < values.length ? pt(at).split(',') : null
  return (
    <svg className="wr-spark" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} className={draw ? 'wr-line draw' : 'wr-line'} pathLength={1} fill="none" vectorEffect="non-scaling-stroke" />
      {dot && <circle cx={dot[0]} cy={dot[1]} r="1.6" className="wr-dot" />}
    </svg>
  )
}

/** The titles in a column: the light runs down them, slows, and stays on the one this year earned. */
export function TitleReel({ names, pick }: { names: string[]; pick: number }) {
  const [lit, setLit] = useState(() => (reducedMotion() ? pick : -1))
  useEffect(() => {
    if (reducedMotion()) return
    const total = names.length * 2 + pick
    let n = 0
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      setLit(n % names.length)
      if (n++ < total) timer = setTimeout(tick, 110 + (n / total) ** 3 * 380)
    }
    timer = setTimeout(tick, 400)
    return () => clearTimeout(timer)
  }, [names.length, pick])
  return (
    <ol className="wr-reel">
      {names.map((name, i) => (
        <li key={name} className={i === lit ? 'on' : ''} aria-current={i === pick ? 'true' : undefined}>
          {name}
        </li>
      ))}
    </ol>
  )
}

function Big({ f }: { f: Facts }) {
  const { v } = useCountUp(f.count, 300)
  if (!f.big || f.titles) return null // the reel says the title
  return <h2 className={f.id === 'intro' || f.id === 'outro' ? 'wr-big hero' : 'wr-big'}>{f.count !== undefined ? fmtInt(v) : f.big}</h2>
}

export function Slide({ f }: { f: Facts }) {
  const draw = !reducedMotion()
  return (
    <div className={`wr-slide wr-${f.id}`}>
      {f.id === 'intro' && <Confetti />}
      {f.spark && f.id === 'outro' && <Spark values={f.spark.values} at={f.spark.at} draw={draw} />}
      {f.kicker && <p className="wr-kicker">{f.kicker}</p>}
      <Big f={f} />
      {f.lines.map((l) => (
        <p key={l} className="wr-line-text">
          {l}
        </p>
      ))}
      {f.spark && f.id !== 'outro' && <Spark values={f.spark.values} at={f.spark.at} draw={draw} />}
      {f.rows.length > 0 && (
        <dl className="wr-rows">
          {f.rows.map((r) => (
            <div key={r.label}>
              <dt>{r.label}</dt>
              <dd>
                {r.flag && <Flag code={r.flag} width={22} />}
                <span>{r.value}</span>
              </dd>
            </div>
          ))}
        </dl>
      )}
      {f.badges.length > 0 && (
        <ul className="wr-badges">
          {f.badges.map((b, i) => {
            const I = ICON[b.kind]
            return (
              <li key={b.id} style={{ '--i': i } as React.CSSProperties}>
                <I size={20} strokeWidth={1.75} aria-hidden="true" />
                <b>{b.text}</b>
                <span>{b.day}</span>
              </li>
            )
          })}
        </ul>
      )}
      {f.more && <p className="wr-line-text">{f.more}</p>}
      {f.titles && <TitleReel names={f.titles.names} pick={f.titles.pick} />}
    </div>
  )
}
