// What the Explore page's clean chart shows on top of its line: each layer off until a person ticks it, and the choice
// kept in this browser. Pure but for the storage: chartLayers.test.ts.
export type Layer = 'revenue' | 'payments' | 'usual' | 'notes'
export type Layers = Record<Layer, boolean>

export const LAYERS: Layer[] = ['revenue', 'payments', 'usual', 'notes']
export const NO_LAYERS: Layers = { revenue: false, payments: false, usual: false, notes: false }

const KEY = 'trckable:explore:chart'

export function recallLayers(): Layers {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Layers>
    return { ...NO_LAYERS, ...Object.fromEntries(LAYERS.map((l) => [l, v[l] === true])) }
  } catch {
    return NO_LAYERS
  }
}

export function rememberLayers(l: Layers) {
  try {
    localStorage.setItem(KEY, JSON.stringify(l))
  } catch {
    /* private window: the choice lasts until the page is left */
  }
}

/** What the chart has data for: a layer is listed only then (nothing of payments on a link, nothing of the usual range while it is learned, no revenue while money is the line). */
export function offeredLayers(o: { shared: boolean; money: boolean; payments: boolean; usual: boolean; notes: boolean; moneyLine: boolean }): Layer[] {
  return LAYERS.filter((l) => {
    if (l === 'revenue') return o.money && !o.shared && !o.moneyLine
    if (l === 'payments') return o.payments && !o.shared
    if (l === 'usual') return o.usual
    return o.notes && !o.shared
  })
}
