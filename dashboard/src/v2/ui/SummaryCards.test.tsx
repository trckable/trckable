import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SummaryCards, type SumItem } from './SummaryCards'

const html = (item: Partial<SumItem>) => renderToStaticMarkup(<SummaryCards items={[{ key: 'k', label: 'L', val: '1', ...item }]} />)

describe('the arrow of a change', () => {
  it('follows the number: a rise points up even when it is the bad way', () => {
    const h = html({ tag: '+12%', tone: 'dn' })
    expect(h).toContain('↑ +12%')
    expect(h).toContain('sum-n dn')
  })
  it('points down for a fall that is good', () => {
    expect(html({ tag: '−8%', tone: 'up' })).toContain('↓ −8%')
  })
  it('takes the direction it is given where the tag has no sign', () => {
    expect(html({ tag: 'higher than before', tone: 'dn', dir: 'up' })).toContain('↑ higher than before')
  })
  it('falls back to the tone for a tag with no sign', () => {
    expect(html({ tag: 'new', tone: 'up' })).toContain('↑ new')
    expect(html({ tag: 'same', tone: '' })).not.toContain('↑')
  })
})

describe('the plain variant', () => {
  it('only adds a class, so every other row is as it was', () => {
    const items = [{ key: 'k', label: 'L', val: '1' }]
    expect(renderToStaticMarkup(<SummaryCards items={items} />)).toContain('class="sumrow"')
    expect(renderToStaticMarkup(<SummaryCards items={items} plain />)).toContain('class="sumrow plain"')
  })
})
