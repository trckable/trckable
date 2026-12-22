// What the chart's hover card and the window of a picked moment say.
import { defineCopy } from '../../i18n'

export const copy = defineCopy('v2moment', {
  people: (n: string) => `${n} people`,
  signed: (n: string) => `${n} signed up`,
  sales: (amount: string) => `${amount} in sales`,
  leave: (pct: string) => `${pct} saw one page only`,
  /** "yesterday 31 · +35%": the same point before; the change is left out when there is none. */
  before: (name: string, was: string, pct: string) => `${name} ${was}${pct ? ` · ${pct}` : ''}`,
  usual: (lo: string, hi: string) => `usually ${lo} to ${hi}`,
  more: 'More',
  nums: { people: 'People', signups: 'Signed up', money: 'Money' },
  lists: { sources: 'Came from', countries: 'Countries', pages: 'Pages', devices: 'Devices' },
  none: 'Nobody in this list.',
  loading: 'Loading',
  failed: 'We could not load this moment',
  prev: 'Earlier',
  next: 'Later',
  only: (span: string) => `Show only this ${span} in Explore`,
  spans: { day: 'day', week: 'week', month: 'month', hour: 'hour' },
})
