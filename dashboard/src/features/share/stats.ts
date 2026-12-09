// The small numbers under the people card's chart: the person picks up to three of the server's ids (cards.MaxStats),
// and they show in the order picked. The first send of the card names them; none picked is the server's own default.
export const STAT_IDS = ['engaged', 'avgtime', 'pageviews', 'visitors', 'bounce', 'country', 'page', 'source', 'revenue'] as const
export type StatId = (typeof STAT_IDS)[number]
export const MAX_STATS = 3
export const DEFAULT_STATS: StatId[] = ['engaged', 'avgtime', 'country']
/** The card's own big number: the picture is always asked for visitors, so that one is never offered as a small number. */
export const BIG_STAT: StatId = 'visitors'

/** What the person can pick: every number but the big one, and revenue only where revenue is connected. */
export const statChoices = (revenue: boolean): StatId[] => STAT_IDS.filter((id) => id !== BIG_STAT && (revenue || id !== 'revenue'))

/** The menu's groups: the numbers about visits, and the tops. */
export const STAT_GROUPS: { id: 'visits' | 'top'; ids: StatId[] }[] = [
  { id: 'visits', ids: ['engaged', 'avgtime', 'pageviews', 'bounce', 'revenue'] },
  { id: 'top', ids: ['country', 'page', 'source'] },
]

/** What slot `slot` can take: the choices not used in another slot (revenue only where connected). */
export const slotChoices = (picked: StatId[], slot: number, revenue: boolean): StatId[] => statChoices(revenue).filter((id) => picked[slot] === id || !picked.includes(id))

/** Whether a slot may be emptied: not the last pick, and not one that is empty already. */
export const canClear = (picked: StatId[], slot: number) => slot < picked.length && picked.length > 1

/** The pick after slot `slot` takes `id` (an empty slot adds at the end), or none (the slot closes up). */
export function setSlot(picked: StatId[], slot: number, id: StatId | null): StatId[] {
  if (id === null) return canClear(picked, slot) ? picked.filter((_, i) => i !== slot) : picked
  if (picked.some((x, i) => x === id && i !== slot)) return picked
  if (slot < picked.length) return picked.map((x, i) => (i === slot ? id : x))
  return picked.length < MAX_STATS ? [...picked, id] : picked
}

/** What was kept, with anything this build does not know, repeated or over the limit dropped; nothing left is the default. */
export function cleanStats(raw: unknown): StatId[] {
  const list: unknown[] = Array.isArray(raw) ? raw : []
  const out = list.filter(isStat).filter((id, i, all) => all.indexOf(id) === i).slice(0, MAX_STATS)
  return out.length > 0 ? out : DEFAULT_STATS
}

const isStat = (id: unknown): id is StatId => STAT_IDS.some((x) => x === id) && id !== BIG_STAT
