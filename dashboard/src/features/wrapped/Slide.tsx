// One slide, in its own colour world: one large illustration built from the site's real numbers, and the words beside
// it (below it on a phone). The same facts and art geometry paint the pictures for sharing (paint.ts).
import { Award, ExternalLink, Globe, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { Ghost, Name } from '../../components/Logo'
import { fmtInt } from '../../lib/format'
import { reducedMotion, useCountUp } from '../../lib/motion'
import { Flag } from '../../v2/ui/Flag'
import { worldVar } from './art'
import { CalendarArt, DotsArt, GhostArt, PinArt } from './ArtOne'
import { MedalsArt, Ribbon, SealArt, SourcesArt } from './ArtTwo'
import { Confetti } from './Confetti'
import type { Facts } from './model'

/** The slot machine: the titles spin past (a CSS animation, still at the end) and the last one stops in the window. */
export function TitleReel({ names, pick }: { names: string[]; pick: number }) {
  const rows = [...names, ...names, ...names]
  return (
    <div className="wr-reel" aria-label={names[pick]}>
      <div className="wr-reel-track" style={{ '--at': names.length * 2 + pick } as React.CSSProperties} aria-hidden="true">
        {rows.map((n, i) => (
          <span key={i}>{n}</span>
        ))}
      </div>
    </div>
  )
}

/** The words one letter at a time, each letter showing a moment after the one before; whole words stay whole. */
function Typed({ text }: { text: string }) {
  const words = text.split(' ')
  const first = words.map((_, w) => words.slice(0, w).reduce((n, x) => n + Array.from(x).length, 0))
  return (
    <>
      {words.map((word, w) => (
        <span key={w}>
          {w > 0 && ' '}
          <span className={word.length > 16 ? undefined : 'wr-word'}>
            {Array.from(word).map((ch, i) => (
              <span key={i} className="wr-char" style={{ '--c': first[w] + i } as React.CSSProperties}>
                {ch}
              </span>
            ))}
          </span>
        </span>
      ))}
    </>
  )
}

function Big({ f }: { f: Facts }) {
  const { v } = useCountUp(f.count, 300)
  if (!f.big || f.titles) return null // the reel says the title
  const hero = f.id === 'intro' || f.id === 'outro'
  // The longest word sets how large the words can be: a domain stays whole, and fits its column.
  const longest = Math.max(...f.big.split(' ').map((w) => w.length))
  const style = { '--fit': Math.max(4, Math.min(18, 135 / longest)) } as React.CSSProperties
  let shown: ReactNode = f.big
  if (f.count !== undefined) shown = fmtInt(v)
  else if (f.id === 'intro') shown = <Typed text={f.big} />
  return (
    <h2 className={hero ? 'wr-big hero' : 'wr-big'} style={style}>
      {shown}
    </h2>
  )
}

/** The three facts of the outro, each in a tile with its icon. */
function Tiles({ f }: { f: Facts }) {
  const icons = [Users, f.src.source ? ExternalLink : Globe, Award]
  return (
    <ul className="wr-tiles">
      {f.lines.map((l, i) => {
        const I = icons[Math.min(i, icons.length - 1)]
        return (
          <li key={l} style={{ '--i': i } as React.CSSProperties}>
            <I size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>{l}</span>
          </li>
        )
      })}
    </ul>
  )
}

function Art({ f, draw }: { f: Facts; draw: boolean }) {
  switch (f.id) {
    case 'intro':
      return <GhostArt />
    case 'started':
      return <CalendarArt f={f} />
    case 'people':
      return <DotsArt f={f} />
    case 'best':
      return <PinArt f={f} draw={draw} />
    case 'sources':
      return <SourcesArt f={f} />
    case 'milestones':
      return <MedalsArt f={f} />
    case 'title':
      return <SealArt f={f} />
    case 'outro':
      return null
  }
}

export function Slide({ f }: { f: Facts }) {
  const draw = !reducedMotion()
  const words = f.id === 'outro' ? null : f.lines
  return (
    <div className={`wr-slide wr-${f.id}`} style={{ '--w': worldVar(f.id) } as React.CSSProperties}>
      <div className="wr-grain" aria-hidden="true" />
      {f.id === 'intro' && <Confetti />}
      {f.id === 'outro' && <Ribbon f={f} draw={draw} />}
      <div className="wr-art">
        <Art f={f} draw={draw} />
      </div>
      <div className="wr-text">
        {f.kicker && <p className="wr-kicker">{f.kicker}</p>}
        <Big f={f} />
        {f.titles && <TitleReel names={f.titles.names} pick={f.titles.pick} />}
        {words?.map((l) => (
          <p key={l} className={f.id === 'people' ? 'wr-pill' : 'wr-line-text'}>
            {l}
          </p>
        ))}
        {f.rows.length > 0 && (
          <dl className="wr-rows">
            {f.rows.map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd>
                  {r.flag && <Flag code={r.flag} width={26} />}
                  <span>{r.value}</span>
                </dd>
              </div>
            ))}
          </dl>
        )}
        {f.more && <p className="wr-line-text">{f.more}</p>}
        {f.id === 'outro' && <Tiles f={f} />}
      </div>
      {f.id === 'outro' && !f.src.hide_brand && (
        <span className="wr-logo">
          <Ghost size={20} />
          <Name />
        </span>
      )}
    </div>
  )
}
