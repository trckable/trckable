// The card to change the funnel: its steps as numbered chips, one "+ Add step" that opens a search over the pages, and
// the note on when counting starts. It sits in the card's body, on the card's own surface.
import { Flag, Plus, X } from 'lucide-react'
import { createElement, useState } from 'react'
import { setView } from '../../../lib/url'
import { copy } from '../copy'
import type { XCtx } from '../ctx'
import { pageIcon } from '../pageIcon'
import type { Funnel } from '../types'

const label = (p: string) => (p === '/' ? copy.homePage : p)

function Chip({ n, name, page, onRemove, removeLabel }: { n?: number; name: string; page?: string; onRemove?: () => void; removeLabel: string }) {
  const ico = page === undefined ? null : createElement(pageIcon(page), { 'aria-hidden': true })
  return (
    <span className="xfst">
      {n !== undefined && <b>{n}</b>}
      {ico}
      <span className="nm">{name}</span>
      {onRemove && (
        <button type="button" aria-label={removeLabel} onClick={onRemove}>
          <X aria-hidden="true" />
        </button>
      )}
    </span>
  )
}

// The funnel's steps live in the address ("fs="), the same list "Save this funnel" keeps: adding or removing a step
// rewrites that list, so the suggested steps can be dropped too and what is saved is what is on screen.
const MIN_STEPS = 2

function Picker({ x, spec, pages, onDone }: { x: XCtx; spec: Funnel['spec']; pages: Funnel['pages']; onDone: () => void }) {
  const [q, setQ] = useState('')
  const hits = pages.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()))
  const add = (name: string, kind: 'step' | 'goal') => {
    if (kind === 'goal') x.addCustom(name, 'goal')
    else if (!spec.some((s) => s.kind === 'page' && s.value === name)) setView({ funnel: [...spec, { kind: 'page', value: name }] })
    onDone()
  }
  return (
    <div className="xfpk">
      <input type="text" autoFocus value={q} placeholder={copy.searchPages} aria-label={copy.searchPages} onChange={(e) => setQ(e.target.value)} />
      <div className="xfpl" role="list">
        {hits.length === 0 && <span className="xnone">{copy.noPageMatch}</span>}
        {hits.map((p) => {
          return (
            <div key={p.name} className="xfpr" role="listitem">
              <button type="button" className="xfpn" onClick={() => add(p.name, 'step')}>
                {createElement(pageIcon(p.name), { 'aria-hidden': true })}
                <span className="nm">{label(p.name)}</span>
              </button>
              <button type="button" className="xfpg" aria-label={copy.addGoalFor(label(p.name))} title={copy.addGoalFor(label(p.name))} onClick={() => add(p.name, 'goal')}>
                <Flag aria-hidden="true" />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function FunnelEditor({ x, d }: { x: XCtx; d: Funnel }) {
  const { goals } = x.custom
  const [picking, setPicking] = useState(false)
  const all = d.spec.map((s) => ({ name: label(s.value), page: s.kind === 'page' ? s.value : undefined }))
  const drop = (i: number) => setView({ funnel: d.spec.filter((_, j) => j !== i) })
  return (
    <div className="xedc">
      <div className="xfs">
        {all.map((s, i) => (
          <span key={`${i}${s.name}`} className="xfsi">
            {i > 0 && <span className="xfar" aria-hidden="true">{'→'}</span>}
            <Chip n={i + 1} name={s.name} page={s.page} removeLabel={copy.removeStep(s.name)} onRemove={all.length > MIN_STEPS ? () => drop(i) : undefined} />
          </span>
        ))}
        {goals.map((n, i) => (
          <Chip key={`g${n}`} name={copy.goalChip(label(n))} page={n} removeLabel={copy.removeGoal(n)} onRemove={() => x.removeCustom('goal', i)} />
        ))}
        <button type="button" className="xb xfadd" id="xAdd" aria-expanded={picking} onClick={() => setPicking(!picking)}>
          <Plus aria-hidden="true" />
          {all.length === 0 ? copy.pickFirst : copy.addStep}
        </button>
      </div>
      {picking && <Picker x={x} spec={d.spec} pages={d.pages} onDone={() => setPicking(false)} />}
      <div className="xedf">
        <span>{copy.countsFrom}</span>
        <button type="button" className="xb" id="xSaveF" onClick={() => x.setEdit(false)}>
          {copy.done}
        </button>
      </div>
    </div>
  )
}
