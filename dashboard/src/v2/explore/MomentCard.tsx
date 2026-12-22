// The chart's hover card: the time, the point's numbers, how it stands against before, and how to see who was there.
import { ChevronRight } from 'lucide-react'
import { againstOf, linesOf, type Facts } from './momentPoint'
import { copy } from './momentCopy'
import './moment.css'

interface Props {
  facts: Facts
  money: ((minor: number) => string) | null
  /** Where the point can be opened: a mouse says so in words, a finger gets a button. */
  open: { touch: boolean; run: () => void } | null
}

export function MomentCard({ facts, money, open }: Props) {
  const { lead, second } = linesOf(facts, money)
  const against = againstOf(facts)
  return (
    <div className="xmo-card">
      <span className="xmo-when">{facts.label}</span>
      <b className="xmo-lead">{lead}</b>
      {against && <span className="xmo-vs">{against}</span>}
      {second.map((s) => (
        <span key={s} className="xmo-more">{s}</span>
      ))}
      {open && !open.touch && (
        <span className="xmo-see">
          {copy.more}
          <ChevronRight size={12} aria-hidden="true" />
        </span>
      )}
      {open?.touch && (
        <button type="button" className="xmo-btn" onClick={open.run}>
          {copy.more}
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
