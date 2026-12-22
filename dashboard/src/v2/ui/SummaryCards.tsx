// The one summary card: a small uppercase label, the number under it, one muted line under that (the change, then what it is against).
// Every row of number tiles above a table or a page uses this, so they all look the same.
import type { ReactNode } from 'react'
import { Smartphone } from 'lucide-react'
import { Ico } from './icons'
import { RollText } from './RollText'
import type { Tone } from '../explore/types'
import './summary.css'

export interface SumItem {
  key: string
  label: ReactNode
  val: string
  unit?: string
  /** The change against before, shown first in the line under the number. */
  tag?: string
  tone?: Tone
  /** What the number is of or against. */
  sub?: string
  /** The line in full, when the card shows it shortened. */
  subTitle?: string
  /** A small picture of the icon set in a soft square before the label. */
  icon?: string
  /** A country's flag, a device's mark or a status dot shown before the number. */
  mark?: ReactNode
  /** Where the score sits from good to poor, 0 to 1. */
  at?: number
  /** The value in full, when it is shortened. */
  title?: string
  /** A slim chart under the line: a sparkline or a share bar, in the card's colour. */
  chart?: ReactNode
  color?: string
  /** A quiet line of its own under the card's last line, that filters when tapped. */
  chip?: { text: string; on: boolean; onClick: () => void }
  onClick?: () => void
  /** A card that picks something: the one picked now. */
  on?: boolean
  /** Which way the number moved, for the arrow; absent: the sign of the change says it, else the tone. A rise that is bad (more people leaving) is an up arrow in the red. */
  dir?: 'up' | 'dn'
  data?: string
}

const ARROW = { '': '', up: '↑ ', dn: '↓ ' }

/** The way a change moved, from its sign (+12%, −35%); none where it does not start with one. */
function signOf(tag: string | undefined): 'up' | 'dn' | undefined {
  if (tag?.startsWith('+')) return 'up'
  return /^[−-]/.test(tag ?? '') ? 'dn' : undefined
}

function Body({ k }: { k: SumItem }) {
  return (
    <>
      <div className="sum-h">
        {k.icon && <span className="sum-i"><Ico name={k.icon} /></span>}
        <div className={typeof k.label === 'string' ? 'sum-l cut' : 'sum-l'} title={typeof k.label === 'string' ? k.label : undefined}>{k.label}</div>
      </div>
      <div className="sum-v" title={k.title}>
        {k.mark}
        <RollText text={k.val} />
        {k.unit && <small>{k.unit}</small>}
      </div>
      {k.at !== undefined && (
        <div className="sum-g" aria-hidden="true">
          <i /><i /><i />
          <b style={{ left: `${k.at * 100}%` }} />
        </div>
      )}
      {(k.tag || k.sub) && (
        <div className="sum-d" title={k.subTitle}>
          {k.tag && <span className={`sum-n ${k.tone ?? ''}`}>{ARROW[k.dir ?? signOf(k.tag) ?? k.tone ?? ''] + k.tag}</span>}
          {k.sub}
        </div>
      )}
      {k.chip && (
        <button type="button" className={`sum-chip${k.chip.on ? ' on' : ''}`} aria-pressed={k.chip.on} onClick={k.chip.onClick}>
          <Smartphone size={13} aria-hidden="true" />
          <span>{k.chip.text}</span>
        </button>
      )}
      {k.chart && <div className="sum-c" style={k.color ? { color: k.color } : undefined}>{k.chart}</div>}
    </>
  )
}

/** `plain`: one light row, no box on each number, a divider between them (the one page's numbers). */
export function SummaryCards({ items, plain }: { items: SumItem[]; plain?: boolean }) {
  return (
    <div className="xkw">
      <div className={`sumrow${plain ? ' plain' : ''}`}>
        {items.map((k) =>
          k.onClick ? (
            <button key={k.key} type="button" className={`sum tap ${k.tone === 'dn' ? 'dn' : ''}${k.on ? ' on' : ''}`} data-sum={k.data} aria-pressed={k.on} onClick={k.onClick}>
              <Body k={k} />
            </button>
          ) : (
            <div key={k.key} className={`sum ${k.tone === 'dn' ? 'dn' : ''}`} data-sum={k.data}>
              <Body k={k} />
            </div>
          ),
        )}
      </div>
    </div>
  )
}
