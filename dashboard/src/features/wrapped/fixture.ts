// A year for the tests: what the server would say of a site that started in January and grew.
import type { Wrapped } from './types'

export const year: Wrapped = {
  year: 2026,
  available: true,
  start: '2026-01-14',
  people: 12480,
  growth: { factor: 3.4, since: '2026-02' },
  best_day: { day: '2026-06-03', people: 410 },
  series: Array.from({ length: 200 }, (_, i) => 10 + i),
  source: 'news.ycombinator.com',
  country: 'DE',
  title: 'fast_grower',
  milestones: [
    { kind: 'visitors', step: '1000', value: 1000, day: '2026-03-02' },
    { kind: 'visitors', step: '10000', value: 10000, day: '2026-09-10' },
  ],
  hide_brand: false,
}
