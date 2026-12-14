// The flat map: the world's countries (lib/worldmap.ts) with the people on it as faces, in the 3D globe's place. The
// same pins, tip, popover and crowd list; drag to move, the wheel (with Ctrl or Cmd, or once it has focus), two fingers or
// the buttons to zoom. Countries with somebody in them take the accent colour.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointer, type ReactNode } from 'react'
import { MAP_H, MAP_W } from '../../../lib/worldmap'
import { countryName } from '../../../lib/format'
import { copy } from '../copy'
import { flatOf, flatPaths, GRID } from './countryShapes'
import { markersOf, type Marker } from './flatMarkers'
import type { Pin } from './geo'
import { GlobeFace } from './GlobeFace'
import { GlobeZoom } from './GlobeZoom'
import type { Pick } from './GlobeStage'
import { flatNames, nameText } from './names'
import { nameOf, tipText } from './tip'

const ZOOM_MAX = 8
/** Under this stage width the popover is a sheet over the foot of the map. */
const SHEET_W = 700
/** How long a new arrival's place is written beside their face. */
const LABEL_MS = 4000

interface View {
  /** Zoom: 1 shows the whole map. */
  k: number
  /** The map point (0..MAP_W, 0..MAP_H) at the middle of the stage. */
  cx: number
  cy: number
}
const HOME: View = { k: 1, cx: MAP_W / 2, cy: MAP_H / 2 }
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function GlobeFlat({ pins, tint, people, sel, full, onPick, onCrowd, children }: { pins: Pin[]; tint: string[]; people: number; sel: Pick | null; full: boolean; onPick: (key: string) => void; onCrowd: (keys: string[]) => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [view, setView] = useState<View>(HOME)
  const [tip, setTip] = useState<Marker | null>(null)
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set())
  const ptrs = useRef(new Map<number, { x: number; y: number }>())
  const drag = useRef({ on: false, moved: false, x: 0, y: 0 })
  const pinch = useRef({ d0: 0, k0: 1 })
  const { w, h } = size
  // The map fits the stage whole at zoom 1; every zoom step is on top of that.
  const base = h ? Math.min(w / MAP_W, h / MAP_H) : 0
  const sc = base * view.k
  const place = (lat: number, lon: number): [number, number] => {
    const [mx, my] = flatOf(lat, lon)
    return [w / 2 + (mx - view.cx) * sc, h / 2 + (my - view.cy) * sc]
  }
  // The markers change with the people and the view, not with every tick of the clock.
  const sig = pins.map((p) => p.sig).join()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- sig is the pins' content, place follows the view
  const markers = useMemo(() => (w ? markersOf(pins, place) : []), [sig, w, h, view])
  const lit = useMemo(() => new Set(tint), [tint])
  const names = useMemo(() => flatNames(w, h, view.cx, view.cy, sc, markers.map((m) => ({ x: m.x, y: m.y, r: 17 }))), [w, h, view.cx, view.cy, sc, markers])

  useEffect(() => {
    const el = box.current
    if (!el) return
    const watch = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  // A newcomer's place is written beside their face for a few seconds. The first look has none.
  const before = useRef<Set<string> | null>(null)
  useEffect(() => {
    const now = new Set(pins.map((p) => p.key))
    const old = before.current
    before.current = now
    if (!old) return
    const added = [...now].filter((k) => !old.has(k))
    if (!added.length) return
    setFresh((f) => new Set([...f, ...added]))
    const t = setTimeout(() => setFresh((f) => new Set([...f].filter((k) => !added.includes(k)))), LABEL_MS)
    return () => clearTimeout(t)
  }, [sig]) // eslint-disable-line react-hooks/exhaustive-deps -- sig is the pins' content

  const zoomAt = (f: number, px = w / 2, py = h / 2) =>
    setView((v) => {
      const k = clamp(v.k * f, 1, ZOOM_MAX)
      // The map point under the pointer stays under it.
      const wx = v.cx + (px - w / 2) / (base * v.k)
      const wy = v.cy + (py - h / 2) / (base * v.k)
      return k === 1 ? HOME : { k, cx: clamp(wx - (px - w / 2) / (base * k), 0, MAP_W), cy: clamp(wy - (py - h / 2) / (base * k), 0, MAP_H) }
    })
  const goTo = (lat: number, lon: number, k?: number) => {
    const [mx, my] = flatOf(lat, lon)
    setView((v) => ({ k: k ?? v.k, cx: mx, cy: my }))
  }

  // An opened pin comes to the middle (set while rendering, once, when a different pin is opened).
  const [shown, setShown] = useState(sel?.key ?? null)
  if (shown !== (sel?.key ?? null)) {
    setShown(sel?.key ?? null)
    if (sel) goTo(sel.lat, sel.lon)
  }
  // Leaving full screen puts the zoom back (the view is set while rendering, once, when full screen ends).
  const [wasFull, setWasFull] = useState(full)
  if (wasFull !== full) {
    setWasFull(full)
    if (!full) setView(HOME)
  }

  // The popover and the tip sit at their marker, the way the globe's engine moves them.
  const open = sel ? (markers.find((m) => m.keys.includes(sel.key)) ?? null) : null
  const at = open ? [open.x, open.y] : sel && place(sel.lat, sel.lon)
  const spot = sel ? at : null
  useLayoutEffect(() => {
    const el = box.current?.querySelector<HTMLElement>('.gpop')
    if (el && spot) el.style.transform = `translate3d(${spot[0].toFixed(1)}px,${spot[1].toFixed(1)}px,0)`
  })

  const tap = (m: Marker) => {
    if (m.spots > 1 && view.k < ZOOM_MAX - 0.5) {
      const p = m.top
      goTo(p.lat, p.lon)
      zoomAt(2.4, w / 2, h / 2)
    } else if (m.total > 1) onCrowd(m.keys)
    else onPick(m.top.key)
  }

  const down = (e: ReactPointer<HTMLDivElement>) => {
    if ((e.target as Element).closest('.gzoom, .gpop, .gpin')) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()]
      pinch.current = { d0: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), k0: view.k }
      drag.current.on = false
      return
    }
    drag.current = { on: true, moved: false, x: e.clientX, y: e.clientY }
    box.current?.setPointerCapture?.(e.pointerId)
  }
  const move = (e: ReactPointer<HTMLDivElement>) => {
    const known = ptrs.current.get(e.pointerId)
    if (known) {
      known.x = e.clientX
      known.y = e.clientY
    }
    if (ptrs.current.size >= 2) {
      const [a, b] = [...ptrs.current.values()]
      const want = (pinch.current.k0 * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.current.d0
      zoomAt(want / view.k, (a.x + b.x) / 2 - (box.current?.getBoundingClientRect().left ?? 0), (a.y + b.y) / 2 - (box.current?.getBoundingClientRect().top ?? 0))
      return
    }
    const d = drag.current
    if (!d.on) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (Math.abs(dx) + Math.abs(dy) < 3 && !d.moved) return
    d.moved = true
    d.x = e.clientX
    d.y = e.clientY
    setView((v) => ({ ...v, cx: clamp(v.cx - dx / sc, 0, MAP_W), cy: clamp(v.cy - dy / sc, 0, MAP_H) }))
  }
  const up = (e: ReactPointer<HTMLDivElement>) => {
    ptrs.current.delete(e.pointerId)
    drag.current.on = false
  }

  // The wheel zooms where the pointer is: always in full screen, otherwise with Ctrl or Cmd (a trackpad pinch) or once the map has focus, so the page still scrolls past it.
  const latest = useRef({ full, zoomAt })
  useEffect(() => {
    latest.current = { full, zoomAt }
  })
  useEffect(() => {
    const el = box.current
    if (!el) return
    const wheel = (e: WheelEvent) => {
      if ((e.target as Element).closest('.gpop')) return
      if (!(latest.current.full || e.ctrlKey || e.metaKey || document.activeElement === el)) return
      e.preventDefault()
      const px = e.deltaMode === 1 ? 33 : 1
      const r = el.getBoundingClientRect()
      latest.current.zoomAt(Math.exp(-e.deltaY * px * (e.ctrlKey ? 0.012 : 0.0018)), e.clientX - r.left, e.clientY - r.top)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])

  const keys = (e: KeyboardEvent) => {
    if (e.key === '+' || e.key === '=') zoomAt(1.5)
    else if (e.key === '-' || e.key === '_') zoomAt(1 / 1.5)
    else if (e.key === '0') setView(HOME)
    else return
    e.preventDefault()
  }

  const sheet = w > 0 && w < SHEET_W
  return (
    // The stage is one control for the keyboard: + - and 0 zoom; the pins are buttons of their own.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex -- a map has no native controls
    <div className={`gstage gflat${sheet ? ' gs-sheet' : ''}`} ref={box} role="application" tabIndex={0} aria-label={copy.mapLabel(people)} onKeyDown={keys} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {w > 0 && (
        <svg className="gmap" width={w} height={h} aria-hidden="true">
          <g transform={`translate(${w / 2 - view.cx * sc} ${h / 2 - view.cy * sc}) scale(${sc})`}>
            <path d={GRID} className="gg" vectorEffect="non-scaling-stroke" />
            {flatPaths().map(([cc, d]) => (
              <path key={cc} d={d} className={lit.has(cc) ? 'gc on' : 'gc'} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
          {names.map((p) => (
            <text key={p.cc} className="gname" x={p.x} y={p.y}>
              {nameText(p.cc)}
            </text>
          ))}
        </svg>
      )}
      {markers.map((m) => {
        if (m.x < -30 || m.x > w + 30 || m.y < -30 || m.y > h + 30) return null
        const on = sel !== null && m.keys.includes(sel.key)
        const label = m.total === 1 && fresh.has(m.top.key)
        return (
          <button
            key={m.top.cc + '/' + m.top.city}
            type="button"
            className={`gpin${on ? ' on' : ''}`}
            style={{ transform: `translate3d(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px,0)` }}
            aria-label={m.total > 1 ? copy.crowdTip(m.total, m.top.city || countryName(m.top.cc)) : nameOf(m.top)}
            onClick={() => tap(m)}
            onPointerEnter={() => setTip(m)}
            onPointerLeave={() => setTip(null)}
            onFocus={() => setTip(m)}
            onBlur={() => setTip(null)}
          >
            {m.total > 1 ? <span className="gpin-n">{m.total > 99 ? '99+' : m.total}</span> : <GlobeFace visitor={m.top.visitor} country={m.top.cc} />}
            {label && <span className="gpin-lab">{m.top.city || countryName(m.top.cc)}</span>}
          </button>
        )
      })}
      {tip && !(sel && tip.keys.includes(sel.key)) && (
        <div className="gtip" role="tooltip" style={{ transform: `translate3d(${tip.x.toFixed(1)}px,${tip.y.toFixed(1)}px,0)` }}>
          {tipText(tip.top, tip.total)}
        </div>
      )}
      {children}
      <GlobeZoom onIn={() => zoomAt(1.6)} onOut={() => zoomAt(1 / 1.6)} onHome={() => setView(HOME)} />
    </div>
  )
}
