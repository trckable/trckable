// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'
import { readView } from '../../../lib/url'
import type { XCtx } from '../ctx'
import type { Funnel } from '../types'
import { FunnelEditor } from './FunnelEditor'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const x = { custom: { steps: [], goals: [] }, addCustom: () => {}, removeCustom: () => {}, setEdit: () => {} } as unknown as XCtx
const funnel = (spec: Funnel['spec']) => ({ spec, pages: [{ name: '/pricing' }, { name: '/signup' }] }) as unknown as Funnel

function mount(spec: Funnel['spec']) {
  const el = document.createElement('div')
  document.body.append(el)
  act(() => createRoot(el).render(<FunnelEditor x={x} d={funnel(spec)} />))
  return el
}
const stepsInUrl = () => (readView(new URLSearchParams(location.search)).funnel ?? []).map((s) => s.value)

describe('FunnelEditor', () => {
  it('lets every step go while more than two are left, the suggested ones too', () => {
    history.replaceState(null, '', '/')
    const el = mount([{ kind: 'page', value: '/' }, { kind: 'page', value: '/login' }, { kind: 'goal', value: 'Homepage visit' }])
    const x2 = el.querySelectorAll('.xfst button')
    expect(x2).toHaveLength(3)
    act(() => (x2[1] as HTMLButtonElement).click())
    expect(stepsInUrl()).toEqual(['/', 'Homepage visit'])
  })
  it('keeps the last two steps', () => {
    const el = mount([{ kind: 'page', value: '/' }, { kind: 'page', value: '/pricing' }])
    expect(el.querySelectorAll('.xfst button')).toHaveLength(0)
  })
  it('adds a picked page to the funnel itself, so saving keeps it', () => {
    history.replaceState(null, '', '/')
    const el = mount([{ kind: 'page', value: '/' }, { kind: 'page', value: '/login' }])
    act(() => (el.querySelector('#xAdd') as HTMLButtonElement).click())
    const pick = [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('/signup')) as HTMLButtonElement
    act(() => pick.click())
    expect(stepsInUrl()).toEqual(['/', '/login', '/signup'])
  })
})
