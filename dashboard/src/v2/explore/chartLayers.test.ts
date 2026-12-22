import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NO_LAYERS, offeredLayers, recallLayers, rememberLayers } from './chartLayers'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) })
})

const all = { shared: false, money: true, payments: true, usual: true, notes: true, moneyLine: false }

describe('the chart layers', () => {
  it('are all off until ticked', () => {
    expect(recallLayers()).toEqual(NO_LAYERS)
  })
  it('keep the choice for next time', () => {
    rememberLayers({ ...NO_LAYERS, usual: true })
    expect(recallLayers()).toEqual({ ...NO_LAYERS, usual: true })
  })
  it('survive a storage that fails', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('no') }, setItem: () => { throw new Error('no') } })
    expect(recallLayers()).toEqual(NO_LAYERS)
    expect(() => rememberLayers(NO_LAYERS)).not.toThrow()
  })
  it('list only what the site has data for', () => {
    expect(offeredLayers(all)).toEqual(['revenue', 'payments', 'usual', 'notes'])
    expect(offeredLayers({ ...all, money: false, payments: false })).toEqual(['usual', 'notes'])
    expect(offeredLayers({ ...all, usual: false })).not.toContain('usual')
    expect(offeredLayers({ ...all, notes: false })).not.toContain('notes')
  })
  it('hide revenue while money is the line', () => {
    expect(offeredLayers({ ...all, moneyLine: true })).toEqual(['payments', 'usual', 'notes'])
  })
  it('never offer revenue, payments or notes on a shared link', () => {
    expect(offeredLayers({ ...all, shared: true })).toEqual(['usual'])
  })
  it('list nothing when nothing can be listed', () => {
    expect(offeredLayers({ shared: true, money: true, payments: true, usual: false, notes: true, moneyLine: false })).toEqual([])
  })
})
