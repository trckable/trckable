// The three small numbers under the picture, as three slots left to right: each shows its pick and opens a short menu of the others.
import { ChevronDown } from 'lucide-react'
import { Popover } from '../../kit'
import { copy } from './copy'
import { MAX_STATS, STAT_GROUPS, canClear, setSlot, slotChoices, type StatId } from './stats'

type Props = { picked: StatId[]; revenue: boolean; onChange: (stats: StatId[]) => void }

export function StatSlots({ picked, revenue, onChange }: Props) {
  return (
    <div className="sd-stats" role="group" aria-label={copy.statsTitle}>
      <span className="sd-label">{copy.statsTitle}</span>
      <div>
        {Array.from({ length: MAX_STATS }, (_, slot) => {
          const choices = slotChoices(picked, slot, revenue)
          const now = picked[slot]
          const label = now ? copy.statShort[now] : copy.statNone
          return (
            <Popover
              key={slot}
              label={copy.statSlot(slot + 1)}
              className="menu"
              trigger={(p) => (
                <button type="button" className="sd-stat" {...p} aria-haspopup="menu" aria-label={`${copy.statSlot(slot + 1)}: ${label}`}>
                  <span>{label}</span>
                  <ChevronDown size={10} strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
            >
              {(close) => (
                <div className="menu-list" role="menu" aria-label={copy.statSlot(slot + 1)}>
                  {STAT_GROUPS.map((g) => {
                    const ids = g.ids.filter((id) => choices.includes(id))
                    if (ids.length === 0) return null
                    return (
                      <div key={g.id} className="menu-group" role="group" aria-label={copy.statGroups[g.id]}>
                        <span className="menu-label faint sd-menu-cap">{copy.statGroups[g.id]}</span>
                        {ids.map((id) => (
                          <button key={id} type="button" role="menuitemradio" aria-checked={id === now} onClick={() => { onChange(setSlot(picked, slot, id)); close() }}>
                            <span className="menu-label">{copy.stat[id]}</span>
                          </button>
                        ))}
                      </div>
                    )
                  })}
                  {canClear(picked, slot) && (
                    <button type="button" role="menuitem" onClick={() => { onChange(setSlot(picked, slot, null)); close() }}>
                      <span className="menu-label">{copy.statNone}</span>
                    </button>
                  )}
                </div>
              )}
            </Popover>
          )
        })}
      </div>
    </div>
  )
}
