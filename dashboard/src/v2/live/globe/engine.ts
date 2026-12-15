// The globe's loop, with no React in it: land dots, markers and their pulse all drawn on one canvas, a view that spins on
// its own, a drag with inertia, and hit-testing in plain maths. Only the open popover and the hover tip are DOM, and the
// loop moves those by setting their transform. It runs only while the globe is on screen and the tab is visible, and
// stops (until something wakes it) when nothing moves. A frame builds no objects: the buffers below are made once.
import { countryName } from '../../../lib/format'
import { reducedMotion } from '../../../lib/motion'
import { flagSrc } from '../../ui/Flag'
import { sphereRings } from './countryShapes'
import { clipRing, OUT, REAL, type View } from './horizon'
import { faceSrc, faceTint } from './faceSvg'
import { NAME_PX, namedCountries, nameText, nameWidth, pickNames, type Place, type Spot } from './names'
import { centreOf, leaveScale, popScale, spotsOf, wrap, type Pin } from './geo'

const RAD = Math.PI / 180
/** The land's paths are kept until the view has moved this many degrees (about half a pixel on the ball). */
const SCENE_STEP = 0.15

/** Degrees per millisecond of the slow spin (about one turn a minute and a half). */
const SPIN = 0.004
/** The spin waits this long after a touch, then eases back in over the next stretch. */
const REST_MS = 3000
const EASE_MS = 1500
const POP_MS = 480
const PULSE_MS = 1600
const LEAVE_MS = 600
/** How long a new arrival's place is written beside their face, and how much of it is the fade. */
const LABEL_MS = 4000
const LABEL_FADE_MS = 800
/** A pin's tap target, in CSS pixels across. */
const HIT = 44
/** A marker's picture is this many CSS pixels across; the ring in it is RING across, the same size as the flat map's. */
const CARD = 40
const RING = 34
/** How far in the globe zooms. */
const ZOOM_MIN = 1
const ZOOM_MAX = 8
/** Under this stage width the popover is a sheet over the foot of the globe, not beside the pin. */
const SHEET_W = 700
/** Room the open popover takes beside its pin. */
const POP_W = 420
/** Markers closer than this on the screen (CSS pixels between centres) are one marker with their people added up. */
const CLUSTER_PX = 24
const TAU = Math.PI * 2

/** The colours the globe draws with, from the page's tokens. */
interface Ink {
  land: string
  edge: string
  body: string
  card: string
  lime: string
  bg: string
  ring: string
  text: string
  name: string
  grat: string
}

/** One marker: everyone at one spot (a country, or a city of it) is one marker: a flag for one person, a count for several. */
interface State {
  /** The newest of them: a tap opens this visitor, the tip tells their page. */
  pin: Pin
  /** Every visitor key at the spot (a pick, a keyboard step or the open card on any of them marks it). */
  members: string[]
  count: number
  /** The spot's own place, where the marker sits (the visitors' small spreads are not used). */
  lat: number
  lon: number
  born: number
  /** When somebody new last arrived at the spot (the place is written beside them for a few seconds). */
  label: number
  pulse: number
  gone: number
  /** What changes when someone arrives or acts at the spot (the pulse keys on it). */
  sig: string
  /** Where it was drawn last frame (CSS pixels) and how visible, for the hit test. */
  x: number
  y: number
  a: number
  /** Its place as a unit vector (for gathering near markers). */
  u: [number, number, number]
  /** The marker it is drawn in: itself, or a bigger one close by. The marker holds the sum of the people, its newest visitor and every key. */
  head: State
  total: number
  spots: number
  top: Pin
  keys: string[]
  /** The newest pulse among the spots in the marker. */
  pv: number
  /** The marker's radius as drawn, in CSS pixels. */
  r: number
}

export interface Hooks {
  onPick: (key: string) => void
  /** A marker that zooming cannot split any further: the keys of everyone in it. */
  onCrowd: (keys: string[]) => void
  onHover: (key: string | null) => void
  onSheet: (on: boolean) => void
}

/** A DOM element (the popover or the tip) that follows a spot on the globe. */
export interface Follow {
  /** Where to find it in the stage: it is rendered by React, and found here once it is there. */
  sel: string
  el: HTMLElement | null
  key: string | null
  lat: number
  lon: number
  x: number
  y: number
}

const follower = (sel: string): Follow => ({ sel, el: null, key: null, lat: 0, lon: 0, x: -1, y: -1 })

export class Globe {
  lat = 18
  lon = 10
  /** The spot (pin key) drawn with a ring: the one picked from the list or by keyboard. */
  mark: string | null = null
  /** Frames drawn, the time they took in all, and the longest (read by the performance check). */
  stats = { frames: 0, ms: 0, max: 0 }
  readonly pop = follower('.gpop')
  readonly tip = follower('.gtip')
  private ctx: CanvasRenderingContext2D | null
  private w = 0
  private h = 0
  private dpr = 1
  private raf = 0
  private last = 0
  private still = 0
  private vx = 0
  private vy = 0
  /** True while a pin is open: the globe does not spin. */
  held = false
  private onScreen = true
  private sheet = false
  private cx = 0
  private cy = 0
  /** Room kept free at the top (the chips float there) and at the foot of the stage: the ball sits in what is left. */
  private inset = { top: 0, bottom: 0 }
  /** The zoom now, and where it is heading: it eases between the two. */
  zoom = 1
  zoomT = 1
  private ptrs = new Map<number, { x: number; y: number }>()
  private pinch = { on: false, d0: 1, z0: 1 }
  private tap = { t: 0, x: 0, y: 0 }
  private moved = false
  private first = true
  private target = { on: false, lat: 0, lon: 0 }
  private drag = { on: false, id: 0, x: 0, y: 0, t: 0 }
  private states: State[] = []
  private hover: string | null = null
  private sprites = new Map<string, HTMLCanvasElement>()
  private flags = new Map<string, HTMLImageElement>()
  /** The countries somebody is in, drawn in the accent colour. */
  private tinted = new Set<string>()
  private tintKey = ''
  /** The land's outlines as paths, kept until the view has moved SCENE_STEP degrees (or the size, zoom or lit countries changed): between, the same paths are drawn again. */
  private landPaths: { whole: Path2D; fill: Path2D; line: Path2D }[] = []
  private landKey = ''
  private landAt = { lat: 0, lon: 0 }
  private home = { lat: 18, lon: 10 }
  private ink: Ink = { land: '', edge: '', body: '', card: '', lime: '', bg: '', ring: '', text: '', name: '', grat: '' }
  private inkAt = -9999
  /** A hidden element the theme tokens are resolved on (see colours). */
  private probe: HTMLElement | null = null
  /** The markers are gathered again (a marker came or went, or the zoom changed enough). */
  private regroup = true
  private groupAt = -1
  /** How many markers there are after gathering. */
  private heads = 0
  /** The busiest spot is faced once, when the first people arrive. */
  private faced = false
  private motion: MediaQueryList | null = null

  constructor(
    private canvas: HTMLCanvasElement,
    private hooks: Hooks,
  ) {
    this.ctx = canvas.getContext('2d')
    ;(canvas as HTMLCanvasElement & { __globe?: Globe }).__globe = this
    document.addEventListener('visibilitychange', this.wake)
    this.motion = matchMedia('(prefers-reduced-motion: reduce)')
    this.motion.addEventListener('change', this.wake)
  }

  /** The size in CSS pixels. The picture follows the screen's density, never above two, and one on a weak device. */
  resize(w: number, h: number) {
    // The same size again (a layout pass that moved nothing): a new canvas size would wipe the picture for a frame.
    if (w === this.w && h === this.h) return
    this.w = w
    this.h = h
    this.cx = w / 2
    this.cy = this.midY()
    if (this.sheet !== w < SHEET_W) this.hooks.onSheet((this.sheet = w < SHEET_W))
    const weak = (navigator.hardwareConcurrency || 8) <= 4 || (matchMedia('(pointer: coarse)').matches && w < 900)
    this.dpr = weak ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    this.canvas.width = Math.round(w * this.dpr)
    this.canvas.height = Math.round(h * this.dpr)
    this.sprites.clear()
    this.regroup = true
    this.wake()
  }

  setOnScreen(on: boolean) {
    this.onScreen = on
    this.wake()
  }

  /** The people at the spots now, one marker for each spot. A new spot pops in, a spot with a new arrival pulses, a spot that emptied shrinks away. The first set only appears, and the globe turns to face the busiest spot. */
  setPins(pins: readonly Pin[]) {
    const now = performance.now()
    const spots = spotsOf(pins)
    const by = new Map(this.states.map((s) => [`${s.pin.cc}/${s.pin.city}`, s]))
    const seen = new Set<string>()
    let busiest: State | null = null
    for (const [k, g] of spots) {
      seen.add(k)
      const count = g.members.length
      const sig = `${count}:${g.lead.sig}`
      let s = by.get(k)
      if (!s) {
        s = { pin: g.lead, members: g.members, count, lat: g.lead.lat, lon: g.lead.lon, sig, born: this.first ? -1e9 : now, label: this.first ? -1e9 : now, pulse: -1e9, gone: 0, x: 0, y: 0, a: 0, u: [0, 0, 0], head: null as unknown as State, total: count, spots: 1, top: g.lead, keys: g.members, pv: -1e9, r: 0 }
        s.head = s
        this.states.push(s)
      } else {
        if (s.sig !== sig && !s.gone) s.pulse = now
        const was = s.members
        if (!s.gone && g.members.some((m) => !was.includes(m))) s.label = now
        s.pin = g.lead
        s.members = g.members
        s.count = count
        s.lat = g.lead.lat
        s.lon = g.lead.lon
        s.sig = sig
        s.gone = 0
      }
      if (!busiest || count > busiest.count || (count === busiest.count && g.lead.last > busiest.pin.last)) busiest = s
    }
    for (const s of this.states) {
      const p = s.lat * RAD
      s.u[0] = Math.cos(p) * Math.sin(s.lon * RAD)
      s.u[1] = Math.sin(p)
      s.u[2] = Math.cos(p) * Math.cos(s.lon * RAD)
      if (!seen.has(`${s.pin.cc}/${s.pin.city}`) && !s.gone) s.gone = now
    }
    this.regroup = true
    if (busiest && !this.faced) {
      this.faced = true
      // Open on the middle of the people, not on the busiest dot; one place alone is faced as it is.
      const mid = centreOf(this.states.filter((s) => !s.gone).map((s) => ({ lat: s.lat, lon: s.lon, w: s.count }))) ?? busiest
      this.lat = Math.max(-35, Math.min(35, mid.lat))
      this.lon = mid.lon
      this.home = { lat: this.lat, lon: this.lon }
    }
    this.first = false
    this.wake()
  }

  /** The countries somebody is in: their land takes the accent colour. */
  setTint(ccs: readonly string[]) {
    const key = ccs.join()
    if (key === this.tintKey) return
    this.tintKey = key
    this.tinted = new Set(ccs)
    this.wake()
  }

  /** Back to the start: no zoom, the busiest place in the middle. */
  recentre() {
    this.zoomTo(1)
    this.focus(this.home.lat, this.home.lon)
  }

  /** Starts the loop if it is not running (a pin came or went, the size changed, the tab came back). */
  wake = () => {
    if (this.raf || document.hidden || !this.onScreen) return
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }

  /** The middle of the room the ball has. */
  private midY = () => this.inset.top + (this.h - this.inset.top - this.inset.bottom) / 2

  /** The ball's size at 1x: it fits its room, with a little air round it. */
  private radius = () => Math.max(40, Math.min(this.w / 2 - 8, (this.h - this.inset.top - this.inset.bottom) / 2 - 2)) * this.zoom

  /** The room to keep free at the top and the foot, in CSS pixels. */
  setInset(top: number, bottom: number) {
    this.inset = { top, bottom }
    this.cy = this.midY()
    this.wake()
  }

  /** Brings a point to the middle of the view. */
  focus(lat: number, lon: number) {
    this.target.on = true
    this.target.lat = Math.max(-55, Math.min(55, lat))
    this.target.lon = lon
    this.vx = this.vy = 0
    this.wake()
  }

  /** The point of the sphere under a screen point (CSS pixels from the stage's corner), or null off the globe. */
  private under(px: number, py: number): { lat: number; lon: number } | null {
    const R = this.radius()
    const x = (px - this.cx) / R
    const y = -(py - this.cy) / R
    const rho = Math.hypot(x, y)
    if (rho > 1) return null
    if (rho < 1e-6) return { lat: this.lat, lon: this.lon }
    const c = Math.asin(rho)
    const p0 = this.lat * RAD
    return { lat: Math.asin(Math.cos(c) * Math.sin(p0) + (y * Math.sin(c) * Math.cos(p0)) / rho) / RAD, lon: this.lon + Math.atan2(x * Math.sin(c), rho * Math.cos(p0) * Math.cos(c) - y * Math.sin(p0) * Math.sin(c)) / RAD }
  }

  /** Zooms to a level (kept within ZOOM_MIN to ZOOM_MAX), easing; zooming in with a point brings the place under it to the middle. Zoomed in, the globe does not spin; back at 1x it does after a second. */
  zoomTo(z: number, px?: number, py?: number) {
    const nz = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z))
    if (px !== undefined && py !== undefined && nz > this.zoomT) {
      const at = this.under(px, py)
      if (at) this.focus(at.lat, at.lon)
    }
    this.zoomT = nz
    if (nz <= 1.02) this.still = performance.now() - REST_MS + 1000
    this.wake()
  }

  zoomBy(f: number, px?: number, py?: number) {
    this.zoomTo(this.zoomT * f, px, py)
  }

  /** While held the globe does not spin; letting go starts it again after about a second. */
  hold(on: boolean) {
    this.held = on
    if (!on) this.still = performance.now() - REST_MS + 1000
    this.wake()
  }

  down(e: PointerEvent, rect: DOMRect) {
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (this.ptrs.size === 2) {
      // A second finger: a pinch. The drag stops, and the press is no tap.
      const [a, b] = [...this.ptrs.values()]
      this.drag.on = false
      this.moved = true
      this.pinch.on = true
      this.pinch.d0 = Math.max(10, Math.hypot(a.x - b.x, a.y - b.y))
      this.pinch.z0 = this.zoomT
      const at = this.under((a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top)
      if (at) this.focus(at.lat, at.lon)
      return
    }
    if (this.drag.on || this.pinch.on) return
    this.moved = false
    this.target.on = false
    this.drag.on = true
    this.drag.id = e.pointerId
    this.drag.x = e.clientX
    this.drag.y = e.clientY
    this.drag.t = e.timeStamp
    this.vx = this.vy = 0
    this.still = performance.now()
  }

  /** Returns true once the press has become a drag (far enough to not be a tap). */
  move(e: PointerEvent, rect: DOMRect): boolean {
    const known = this.ptrs.get(e.pointerId)
    if (known) {
      known.x = e.clientX
      known.y = e.clientY
    }
    if (this.pinch.on && this.ptrs.size >= 2) {
      const [a, b] = [...this.ptrs.values()]
      this.zoomTo((this.pinch.z0 * Math.hypot(a.x - b.x, a.y - b.y)) / this.pinch.d0)
      return true
    }
    const d = this.drag
    if (!d.on) {
      if (e.pointerType === 'mouse') this.look(e.clientX - rect.left, e.clientY - rect.top)
      return false
    }
    if (d.id !== e.pointerId) return this.moved
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    const dt = Math.max(1, e.timeStamp - d.t)
    if (Math.abs(dx) + Math.abs(dy) > 3) this.moved = true
    if (this.moved) {
      this.turn(dx, dy)
      // The speed the finger left with, smoothed, for the glide after.
      this.vx = this.vx * 0.5 + (dx / dt) * 0.5
      this.vy = this.vy * 0.5 + (dy / dt) * 0.5
      d.x = e.clientX
      d.y = e.clientY
      d.t = e.timeStamp
      this.still = performance.now()
      this.wake()
    }
    return this.moved
  }

  /** The press ended: a tap on a pin picks it; a drag glides on. */
  up(e: PointerEvent, rect: DOMRect) {
    this.ptrs.delete(e.pointerId)
    if (this.pinch.on) {
      if (this.ptrs.size < 2) this.pinch.on = false
      return
    }
    const d = this.drag
    if (!d.on || d.id !== e.pointerId) return
    d.on = false
    if (!this.moved) {
      const px = e.clientX - rect.left
      const py = e.clientY - rect.top
      // Two taps close together zoom in on the spot; one picks a pin.
      if (e.timeStamp - this.tap.t < 320 && Math.hypot(px - this.tap.x, py - this.tap.y) < 30) {
        this.tap.t = 0
        this.zoomBy(2.2, px, py)
      } else {
        this.tap.t = e.timeStamp
        this.tap.x = px
        this.tap.y = py
        const m = this.hitState(px, py)
        if (m) this.openMarker(m)
      }
      this.vx = this.vy = 0
    } else if (e.timeStamp - d.t > 80) this.vx = this.vy = 0
    this.still = performance.now()
    this.wake()
  }

  /** What a tap on a marker does. One that gathers several places opens into them (zooms in on it) while zooming can still split it; when it cannot (the most zoom, or one shared place), its people open as a list. One person opens their card. */
  private openMarker(m: State) {
    if (m.spots > 1 && this.zoomT < ZOOM_MAX - 0.5) {
      this.focus(m.lat, m.lon)
      this.zoomBy(2.4)
    } else if (m.total > 1) this.hooks.onCrowd(m.keys)
    else this.hooks.onPick(m.top.key)
  }

  /** The keyboard's Enter on a visitor's pin: the same as a tap on the marker that holds it. Returns false when no marker holds it. */
  activate(key: string): boolean {
    const m = this.states.find((s) => s.head === s && !s.gone && s.keys.includes(key))
    if (!m) return false
    this.openMarker(m)
    this.wake()
    return true
  }

  /** The size of a pin, by how many there are: whole up to 60, then smaller down to a third. */
  private density(): number {
    return Math.max(0.35, Math.min(1, Math.sqrt(60 / Math.max(1, this.heads))))
  }

  /** The marker whose tap target holds the point, the nearest if several. */
  private hitState(px: number, py: number): State | null {
    let best: State | null = null
    const reach = Math.max(10, (HIT / 2) * this.density())
    let bd = reach * reach
    for (let i = 0; i < this.states.length; i++) {
      const s = this.states[i]
      if (s.head !== s || s.a < 0.3 || s.gone) continue
      const d = (s.x - px) * (s.x - px) + (s.y - py) * (s.y - py)
      if (d < bd) {
        bd = d
        best = s
      }
    }
    return best
  }

  /** The newest visitor of the marker under the point (a tap opens them). */
  hit(px: number, py: number): string | null {
    return this.hitState(px, py)?.top.key ?? null
  }

  private look(px: number, py: number) {
    const k = this.hit(px, py)
    if (k === this.hover) return
    this.hover = k
    this.canvas.style.cursor = k ? 'pointer' : ''
    this.hooks.onHover(k)
  }

  /** Moves the popover or tip to where its pin is on the canvas now (the last place it knew, once the pin has left). */
  private follow(f: Follow, R: number, cx: number, cy: number, sp: number, cp: number) {
    if (!f.key) {
      f.el = null
      return
    }
    if (!f.el?.isConnected) {
      f.el = this.canvas.parentElement?.querySelector<HTMLElement>(f.sel) ?? null
      f.x = -1
    }
    if (!f.el) return
    let seen: State | null = null
    for (let i = 0; i < this.states.length; i++) {
      if (this.states[i].members.includes(f.key)) {
        f.lat = this.states[i].lat
        f.lon = this.states[i].lon
        if (!this.states[i].gone) seen = this.states[i].head
      }
    }
    const p = f.lat * RAD
    const dl = (f.lon - this.lon) * RAD
    // On the screen where its marker was drawn, else where its place is.
    const x = seen ? seen.x : cx + R * Math.cos(p) * Math.sin(dl)
    const y = seen ? seen.y : cy - R * (cp * Math.sin(p) - sp * Math.cos(p) * Math.cos(dl))
    if (Math.abs(x - f.x) < 0.25 && Math.abs(y - f.y) < 0.25) return
    f.x = x
    f.y = y
    f.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`
  }

  private turn(dx: number, dy: number) {
    const k = 1 / (RAD * Math.max(1, this.radius()))
    this.lon = wrap(this.lon - dx * k)
    this.lat = Math.max(-70, Math.min(70, this.lat + dy * k))
  }

  private tick = (now: number) => {
    this.raf = 0
    const t0 = performance.now()
    const dt = Math.min(64, now - this.last)
    this.last = now
    const reduced = reducedMotion()
    let moving = false
    if (this.drag.on) moving = true
    else if (Math.abs(this.vx) + Math.abs(this.vy) > 0.002) {
      this.turn(this.vx * dt, this.vy * dt)
      const f = Math.exp(-dt / 350)
      this.vx *= f
      this.vy *= f
      moving = true
    } else if (this.target.on) {
      const t = this.target
      const dl = wrap(t.lon - this.lon)
      const k = reduced ? 1 : 1 - Math.exp(-dt / 160)
      this.lat += (t.lat - this.lat) * k
      this.lon = wrap(this.lon + dl * k)
      if (Math.abs(dl) + Math.abs(t.lat - this.lat) < 0.1) t.on = false
      moving = true
    } else if (!reduced && !this.held && this.zoomT <= 1.02) {
      const k = Math.max(0, Math.min(1, (now - this.still - REST_MS) / EASE_MS))
      if (k > 0) this.lon = wrap(this.lon + SPIN * dt * k * k * (3 - 2 * k))
      moving = true
    }
    if (Math.abs(this.zoomT - this.zoom) > 0.002) {
      this.zoom = reduced ? this.zoomT : this.zoom + (this.zoomT - this.zoom) * (1 - Math.exp(-dt / 110))
      if (Math.abs(this.zoomT - this.zoom) <= 0.002) this.zoom = this.zoomT
      moving = true
    }
    // An open popover takes room beside its pin (or under it, as a sheet): the globe slides aside to make it.
    const R = this.radius()
    const tx = this.held && !this.sheet ? Math.min(this.w / 2, Math.max(R + 12, this.w - POP_W - 12)) : this.w / 2
    const ty = this.held && this.sheet ? this.h * 0.3 : this.midY()
    if (Math.abs(tx - this.cx) + Math.abs(ty - this.cy) > 0.4) {
      const k = reduced ? 1 : 1 - Math.exp(-dt / 160)
      this.cx += (tx - this.cx) * k
      this.cy += (ty - this.cy) * k
      moving = true
    }
    const animating = this.draw(now, reduced)
    if ((moving || animating) && !document.hidden && this.onScreen) this.raf = requestAnimationFrame(this.tick)
    const ms = performance.now() - t0
    this.stats.frames++
    this.stats.ms += ms
    if (ms > this.stats.max) this.stats.max = ms
  }

  /** The page's colours, read from its theme tokens about once a second (a theme change shows within it). */
  private colours(now: number) {
    if (now - this.inkAt < 1000) return this.ink
    this.inkAt = now
    // Each token is resolved to a plain colour by a hidden probe's `color`: a canvas that cannot read color-mix() would skip the
    // fill and draw the land in the sea's colour. A read that comes back empty (the panel not laid out yet) keeps the last colours.
    const probe = (this.probe ??= this.canvas.parentElement?.appendChild(document.createElement('i')) ?? null)
    if (!probe) return this.ink
    probe.style.display = 'none'
    const v = (n: string) => {
      probe.style.color = ''
      probe.style.color = `var(${n})`
      return getComputedStyle(probe).color
    }
    const next = { name: v('--g-name'), grat: v('--g-grat'), land: v('--g-land'), edge: v('--g-edge'), body: v('--g-sea'), card: v('--mk-card'), lime: v('--mk-lime'), bg: v('--mk-bg'), ring: v('--mk-limeM'), text: v('--mk-text') }
    if (!next.body || !next.land || next.body === next.land) return this.ink
    const was = this.ink.card + this.ink.lime
    this.ink = next
    if (was !== this.ink.card + this.ink.lime) this.sprites.clear()
    return this.ink
  }

  /** A single visitor's marker picture, made once per face (or per country, for a visitor we do not know): a ring with the visitor's face in it, else the flag. The picture loads on first use, and the marker is made again when it is here. */
  private sprite(cc: string, visitor?: string): HTMLCanvasElement {
    const name = visitor ? `v:${visitor}` : cc
    let c = this.sprites.get(name)
    if (c) return c
    let img = this.flags.get(name)
    if (!img) {
      img = new Image()
      this.flags.set(name, img)
      img.onload = () => {
        this.sprites.delete(name)
        this.wake()
      }
      img.src = (visitor ? faceSrc(visitor) : flagSrc(cc)) ?? ''
    }
    c = document.createElement('canvas')
    c.width = c.height = Math.round(CARD * this.dpr)
    const x = c.getContext('2d')
    if (x) {
      x.scale(this.dpr, this.dpr)
      x.shadowColor = this.ink.edge
      x.shadowBlur = 4
      x.fillStyle = 'white'
      x.beginPath()
      x.arc(CARD / 2, CARD / 2, RING / 2, 0, TAU)
      x.fill()
      x.shadowBlur = 0
      x.save()
      x.beginPath()
      x.arc(CARD / 2, CARD / 2, RING / 2 - 2, 0, TAU)
      x.clip()
      if (visitor) {
        x.fillStyle = faceTint(visitor)
        x.fillRect(0, 0, CARD, CARD)
        if (img.complete && img.naturalWidth > 0) x.drawImage(img, CARD / 2 - 14, CARD / 2 - 14, 28, 28)
      } else if (img.complete && img.naturalWidth > 0) {
        // The 4:3 picture, cropped to the middle of the disc.
        x.drawImage(img, CARD / 2 - 18.7, CARD / 2 - 14, 37.4, 28)
      }
      x.restore()
    }
    this.sprites.set(name, c)
    return c
  }

  /** Gathers the spots into markers: spots closer together than CLUSTER_PX on the screen are one marker (the largest spot's place) with their people added up. Done when the spots change or the zoom has moved a step, not every frame. */
  private group(R: number) {
    const step = Math.round(Math.log2(Math.max(1, R)) * 3)
    if (!this.regroup && step === this.groupAt) return
    this.regroup = false
    this.groupAt = step
    const cos = Math.cos(CLUSTER_PX / Math.pow(2, step / 3))
    const live: State[] = []
    for (const s of this.states) {
      s.head = s
      s.total = s.count
      s.spots = 1
      s.top = s.pin
      s.keys = s.members
      if (!s.gone) live.push(s)
    }
    live.sort((a, b) => b.count - a.count || b.pin.last - a.pin.last)
    let heads = 0
    for (let i = 0; i < live.length; i++) {
      const h = live[i]
      if (h.head !== h) continue
      heads++
      for (let j = i + 1; j < live.length; j++) {
        const t = live[j]
        if (t.head !== t || h.u[0] * t.u[0] + h.u[1] * t.u[1] + h.u[2] * t.u[2] < cos) continue
        t.head = h
        if (h.keys === h.members) h.keys = h.members.slice()
        for (const k of t.members) h.keys.push(k)
        h.total += t.count
        h.spots++
        if (t.pin.last > h.top.last) h.top = t.pin
      }
    }
    this.heads = heads
  }

  /** How many people the marker holding this visitor shows (the tip says it). */
  crowdOf(key: string): number | null {
    for (const s of this.states) if (s.head === s && !s.gone && s.keys.includes(key)) return s.total
    return null
  }

  /** The ball itself: the sea a little lighter in the middle, and a soft glow round its edge so it reads as round. */
  private ball(c: CanvasRenderingContext2D, ink: Ink, R: number, cx: number, cy: number) {
    // The glow: a soft ring of the accent colour just outside the edge (a gradient, which costs far less than a blurred shadow).
    const glow = Math.min(36, R * 0.1)
    const h = c.createRadialGradient(cx, cy, R * 0.97, cx, cy, R + glow)
    h.addColorStop(0, ink.lime)
    h.addColorStop(1, 'transparent')
    c.globalAlpha = 0.2
    c.fillStyle = h
    c.beginPath()
    c.arc(cx, cy, R + glow, 0, TAU)
    c.fill()
    c.globalAlpha = 1
    c.fillStyle = ink.body
    c.beginPath()
    c.arc(cx, cy, R, 0, TAU)
    c.fill()
    // Light from the top left: the sea is lighter there and darker towards the rim, with a thin bright line round the edge.
    const g = c.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.05, cx - R * 0.1, cy - R * 0.1, R * 1.15)
    g.addColorStop(0, ink.text)
    g.addColorStop(0.55, ink.body)
    g.addColorStop(1, ink.bg)
    c.globalAlpha = 0.16
    c.fillStyle = g
    c.beginPath()
    c.arc(cx, cy, R, 0, TAU)
    c.fill()
    c.globalAlpha = 0.9
    c.lineWidth = 1
    c.strokeStyle = ink.edge
    c.beginPath()
    c.arc(cx, cy, R - 0.5, 0, TAU)
    c.stroke()
    c.globalAlpha = 1
  }

  /** A faint grid every 30 degrees of latitude and longitude, the parts on the near side only. */
  private graticule(c: CanvasRenderingContext2D, ink: Ink, R: number, cx: number, cy: number, sp: number, cp: number) {
    const path = new Path2D()
    const dot = (p: number, l: number, move: boolean): boolean => {
      const dl = (l - this.lon) * RAD
      const cosc = sp * Math.sin(p) + cp * Math.cos(p) * Math.cos(dl)
      if (cosc <= 0) return false
      const x = cx + R * Math.cos(p) * Math.sin(dl)
      const y = cy - R * (cp * Math.sin(p) - sp * Math.cos(p) * Math.cos(dl))
      if (move) path.moveTo(x, y)
      else path.lineTo(x, y)
      return true
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      let on = false
      for (let lon = -180; lon <= 180; lon += 6) on = dot(lat * RAD, lon, !on)
    }
    for (let lon = -180; lon < 180; lon += 30) {
      let on = false
      for (let lat = -90; lat <= 90; lat += 6) on = dot(lat * RAD, lon, !on)
    }
    c.lineWidth = 0.6
    c.strokeStyle = ink.grat
    c.stroke(path)
  }

  /** Country names on the land: the bigger countries that fit, not near the rim and never over each other. */
  private names(c: CanvasRenderingContext2D, ink: Ink, R: number, cx: number, cy: number, sp: number, cp: number) {
    const pins: Spot[] = []
    for (const s of this.states) if (s.head === s && s.r > 0) pins.push({ x: s.x, y: s.y, r: s.r })
    const cands: Place[] = []
    const all = namedCountries()
    for (let i = 0; i < all.length; i++) {
      const n = all[i]
      const p = n.lat * RAD
      const dl = (n.lon - this.lon) * RAD
      const cosc = sp * Math.sin(p) + cp * Math.cos(p) * Math.cos(dl)
      if (cosc < 0.4) continue
      const text = nameText(n.cc)
      cands.push({
        cc: n.cc,
        x: cx + R * Math.cos(p) * Math.sin(dl),
        y: cy - R * (cp * Math.sin(p) - sp * Math.cos(p) * Math.cos(dl)),
        w: nameWidth(text),
        cw: (n.fw / 1000) * 360 * RAD * R * Math.cos(p) * cosc,
        ch: (n.fh / 500) * 180 * RAD * R * cosc,
        rank: i,
      })
    }
    c.font = `600 ${NAME_PX}px system-ui, sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = ink.name
    for (const p of pickNames(cands, pins)) c.fillText(nameText(p.cc), p.x, p.y)
  }

  /** The countries as filled shapes, the flat map's, turned to face the view: each ring is cut at the horizon (horizon.ts). Countries with somebody in them are drawn again in the accent colour. The outlines are worked out only when the view has moved (see landPaths). */
  private land(c: CanvasRenderingContext2D, ink: Ink, R: number, cx: number, cy: number, sp: number, cp: number) {
    const key = `${R.toFixed(2)}|${cx.toFixed(1)}|${cy.toFixed(1)}|${this.tintKey}`
    const dl = Math.abs((((this.lon - this.landAt.lon) % 360) + 540) % 360 - 180)
    if (key !== this.landKey || dl > SCENE_STEP || Math.abs(this.lat - this.landAt.lat) > SCENE_STEP) {
      this.landPaths = this.outlines(R, cx, cy, sp, cp)
      this.landKey = key
      this.landAt = { lat: this.lat, lon: this.lon }
    }
    for (let pass = 0; pass < 2; pass++) {
      const { whole, fill, line } = this.landPaths[pass]
      c.fillStyle = ink.land
      c.fill(whole)
      c.fill(fill)
      if (pass === 1) {
        c.globalAlpha = 0.4
        c.fillStyle = ink.lime
        c.fill(whole)
        c.fill(fill)
        c.globalAlpha = 1
      }
      c.lineWidth = 0.6
      c.strokeStyle = ink.edge
      c.stroke(whole)
      c.stroke(line)
    }
  }

  /** The outlines for the view as it is now: plain land first, then the lit countries (all of a kind in one set of paths). */
  private outlines(R: number, cx: number, cy: number, sp: number, cp: number) {
    const v: View = { sp, cp, lo: Math.sin(this.lon * RAD), co: Math.cos(this.lon * RAD) }
    const rings = sphereRings()
    // The view's own direction, to skip the rings that cannot be seen at all, and the ones under a pixel or two.
    const vx = cp * v.lo
    const vy = sp
    const vz = cp * v.co
    const out: { whole: Path2D; fill: Path2D; line: Path2D }[] = []
    for (let pass = 0; pass < 2; pass++) {
      // A ring that is whole on this side is one path for both fill and stroke; one cut by the rim or the date line needs its own stroke path.
      const whole = new Path2D()
      const fill = new Path2D()
      const line = new Path2D()
      for (let r = 0; r < rings.length; r++) {
        const ring = rings[r]
        if (this.tinted.has(ring.cc) !== (pass === 1)) continue
        if (ring.mid[0] * vx + ring.mid[1] * vy + ring.mid[2] * vz < -ring.sinr || ring.rad * R < 1.5) continue
        const m = clipRing(ring, v)
        if (m === 0) continue
        let cut = false
        for (let k = 1; k < m; k++) if (!REAL[k]) cut = true
        const f = cut ? fill : whole
        let lx = cx + R * OUT[0]
        let ly = cy - R * OUT[1]
        f.moveTo(lx, ly)
        if (cut) line.moveTo(lx, ly)
        for (let k = 1; k < m; k++) {
          const x = cx + R * OUT[k * 2]
          const y = cy - R * OUT[k * 2 + 1]
          // A point close to the last one drawn adds nothing to a coast (the rim and the cut are kept as they are).
          if (REAL[k] && k + 1 < m && REAL[k + 1] && (x - lx) * (x - lx) + (y - ly) * (y - ly) < 2.2) continue
          lx = x
          ly = y
          f.lineTo(x, y)
          if (cut) {
            if (REAL[k]) line.lineTo(x, y)
            else line.moveTo(x, y)
          }
        }
        f.closePath()
      }
      out.push({ whole, fill, line })
    }
    return out
  }

  /** A new arrival's place, in a small label beside their face for a few seconds, fading at the end. Says whether it is still showing. */
  private arrival(c: CanvasRenderingContext2D, s: State, d: number, now: number, reduced: boolean, ink: Ink): boolean {
    const age = now - s.label
    if (age >= LABEL_MS || s.gone) return false
    const text = s.top.city || countryName(s.top.cc)
    c.font = '600 11px system-ui, sans-serif'
    c.textAlign = 'left'
    const w = Math.min(160, c.measureText(text).width) + 12
    const x = s.x + d / 2 + 2
    const fade = reduced ? 1 : Math.min(1, (LABEL_MS - age) / LABEL_FADE_MS)
    const was = c.globalAlpha
    c.globalAlpha = was * fade
    c.fillStyle = ink.card
    c.beginPath()
    c.roundRect(x, s.y - 10, w, 20, 10)
    c.fill()
    c.fillStyle = ink.text
    c.fillText(text, x + 6, s.y + 0.5, w - 12)
    c.textAlign = 'center'
    c.globalAlpha = was
    return true
  }

  /** One draw: the sphere, its land, then the markers. Says whether a marker is still animating (the loop must go on). */
  private draw(now: number, reduced: boolean): boolean {
    const c = this.ctx
    if (!c || !this.w) return false
    const ink = this.colours(now)
    const R = this.radius()
    const cx = this.cx
    const cy = this.cy
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    c.clearRect(0, 0, this.w, this.h)
    const sp = Math.sin(this.lat * RAD)
    const cp = Math.cos(this.lat * RAD)
    this.ball(c, ink, R, cx, cy)
    this.land(c, ink, R, cx, cy, sp, cp)
    this.graticule(c, ink, R, cx, cy, sp, cp)
    c.globalAlpha = 1
    this.group(R)
    let animating = false
    // A crowd draws its markers smaller, so they can sit close without hiding one another.
    const dense = this.density()
    for (const s of this.states) s.pv = s.pulse
    for (let i = this.states.length - 1; i >= 0; i--) {
      const s = this.states[i]
      if (s.gone && now - s.gone > LEAVE_MS) {
        this.states[i] = this.states[this.states.length - 1]
        this.states.pop()
        continue
      }
      if (s.head !== s) {
        if (s.pulse > s.head.pv) s.head.pv = s.pulse
        s.a = 0
        s.r = 0
      }
    }
    for (const s of this.states) {
      if (s.head !== s) continue
      const dl = (s.lon - this.lon) * RAD
      const p = s.lat * RAD
      const cd = Math.cos(dl)
      const z = sp * Math.sin(p) + cp * Math.cos(p) * cd
      s.x = cx + R * Math.cos(p) * Math.sin(dl)
      s.y = cy - R * (cp * Math.sin(p) - sp * Math.cos(p) * cd)
      let a = z > 0.05 ? Math.min(1, z * 4) : 0
      let sc = 1
      const born = reduced ? 1 : (now - s.born) / POP_MS
      if (born < 1) {
        sc = popScale(born)
        animating = true
      }
      if (s.gone) {
        const k = reduced ? 1 : (now - s.gone) / LEAVE_MS
        sc *= leaveScale(k)
        a *= Math.max(0, 1 - k)
        animating = true
      }
      s.a = a
      s.r = a <= 0.01 || s.x < -CARD || s.x > this.w + CARD || s.y < -CARD || s.y > this.h + CARD ? 0 : (RING / 2) * sc * dense
    }
    // The names go under the pins, and keep clear of them (the pins' places are known by now).
    this.names(c, ink, R, cx, cy, sp, cp)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.globalAlpha = 1
    for (const s of this.states) {
      if (s.head !== s || s.r <= 0) continue
      const { a, r } = s
      const pulse = (now - s.pv) / PULSE_MS
      if (!reduced && pulse < 1 && !s.gone) {
        c.globalAlpha = a * 0.6 * (1 - pulse)
        c.fillStyle = ink.ring
        c.beginPath()
        c.arc(s.x, s.y, r + pulse * 26 * dense, 0, TAU)
        c.fill()
        animating = true
      }
      c.globalAlpha = a
      const marked = this.mark !== null && s.keys.includes(this.mark)
      if (s.total === 1) {
        // One person: their country's flag on a disc.
        if (marked) {
          c.lineWidth = 2
          c.strokeStyle = ink.lime
          c.beginPath()
          c.arc(s.x, s.y, r + 3, 0, TAU)
          c.stroke()
        }
        const d = (r * 2 * CARD) / RING
        c.drawImage(this.sprite(s.top.cc, s.top.visitor), s.x - d / 2, s.y - d / 2, d, d)
        if (this.arrival(c, s, r * 2, now, reduced, ink)) animating = true
        continue
      }
      // Several people: a ring with an accent disc and the count in it, as on the flat map.
      if (marked) {
        c.lineWidth = 2
        c.strokeStyle = ink.lime
        c.beginPath()
        c.arc(s.x, s.y, r + 3, 0, TAU)
        c.stroke()
      }
      c.fillStyle = 'white'
      c.beginPath()
      c.arc(s.x, s.y, r, 0, TAU)
      c.fill()
      c.fillStyle = ink.lime
      c.beginPath()
      c.arc(s.x, s.y, r * (14 / 17), 0, TAU)
      c.fill()
      if (r >= 7) {
        c.fillStyle = ink.bg
        c.font = `700 ${Math.round((12 * r) / (RING / 2))}px system-ui, sans-serif`
        c.fillText(s.total > 99 ? '99+' : String(s.total), s.x, s.y + 0.5)
      }
    }
    c.globalAlpha = 1
    this.follow(this.pop, R, cx, cy, sp, cp)
    this.follow(this.tip, R, cx, cy, sp, cp)
    return animating
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    document.removeEventListener('visibilitychange', this.wake)
    this.motion?.removeEventListener('change', this.wake)
    this.probe?.remove()
    this.probe = null
  }
}
