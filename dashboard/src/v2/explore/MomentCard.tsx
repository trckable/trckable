// The chart's hover card: the time and the change, the point's number large with a bar against the same point before, what
// else happened as marks with their figures, and the way to who was there.
import { ArrowRight, Coins, LogOut, User, UserPlus, type LucideIcon } from 'lucide-react'
import { againstOf, linesOf, type Facts, type Line } from './momentPoint'
import { copy } from './momentCopy'
import './moment.css'

interface Props {
  facts: Facts
  money: ((minor: number) => string) | null
  /** Where the point can be opened: a mouse clicks the point or anywhere on the card, a finger gets a button of its own. */
  open: { touch: boolean; run: () => void } | null
}

const ICONS: Record<Line['kind'], LucideIcon> = { people: User, signups: UserPlus, money: Coins, leave: LogOut }

/** The phrase with its number large and its words quiet, in the order the language has them. */
function Lead({ line }: { line: Line }) {
  const [before, after] = line.text.split(line.num)
  return (
    <span className="xmo-lead">
      {before}
      <b>{line.num}</b>
      {after}
    </span>
  )
}

export function MomentCard({ facts, money, open }: Props) {
  const { lead, second } = linesOf(facts, money)
  const against = againstOf(facts)
  const bar = lead.kind === 'people' ? against?.bar : undefined
  return (
    <div className="xmo-card">
      <span className="xmo-top">
        <span className="xmo-when">{facts.label}</span>
        {against?.tag && <span className={`xmo-tag ${against.tag.up ? 'up' : 'dn'}`}>{against.tag.text}</span>}
      </span>
      <Lead line={lead} />
      {bar && (
        <span className="xmo-bar" aria-hidden="true">
          <i style={{ width: `${bar.now * 100}%` }} />
          <i style={{ width: `${bar.then * 100}%` }} />
        </span>
      )}
      {against && <span className="xmo-vs">{against.text}</span>}
      {second.length > 0 && (
        <span className="xmo-facts">
          {second.map((l) => {
            const Icon = ICONS[l.kind]
            return (
              <span key={l.kind} data-kind={l.kind} role="img" aria-label={l.text} title={l.text}>
                <Icon size={13} strokeWidth={2} aria-hidden="true" />
                {l.num}
              </span>
            )
          })}
        </span>
      )}
      {open && (
        <button type="button" className={open.touch ? 'xmo-btn' : 'xmo-see'} tabIndex={open.touch ? undefined : -1} onClick={open.run}>
          {copy.more}
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
