// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import logos from './logos.json'
import { SourceMark } from './Marks'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root
let host: HTMLDivElement
const draw = (el: React.ReactElement) => act(() => root.render(el))

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

describe('the source mark', () => {
  it('draws the source mark of Stripe from the shared logos', () => {
    draw(<SourceMark s={{ kind: 'payments', provider: 'stripe' }} />)
    expect(host.querySelector('svg path')?.getAttribute('d')).toBe(logos.stripe.d)
    draw(<SourceMark s={{ kind: 'payments', provider: 'paypal' }} />)
    expect(host.querySelector('svg.vf-pmark')).toBeNull()
  })
})
