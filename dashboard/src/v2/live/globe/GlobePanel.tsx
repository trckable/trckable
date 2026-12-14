// Live's globe view, the one lazy chunk: the map (the 3D globe or the flat 2D map) with the people as faces in one card,
// the Rooms beside it, and the Activity across the foot. A face, a room's face or an activity card opens the same
// popover; while it is open the globe holds still.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFullscreen } from '../../../lib/fullscreen'
import type { Row } from '../../../features/live/model'
import { copy } from '../copy'
import { Tick } from '../Tick'
import { keepMap, readMap, type MapMode } from '../viewMode'
import { SegmentedSwitch } from '../../ui/SegmentedSwitch'
import { GlobeActivity } from './GlobeActivity'
import { GlobeFlat } from './GlobeFlat'
import { GlobeHead } from './GlobeHead'
import { GlobeNew } from './GlobeNew'
import { GlobePopover, type Open } from './GlobePopover'
import { GlobeRooms } from './GlobeRooms'
import { GlobeStage, type Pick } from './GlobeStage'
import { pinsOf, tintOf, type CityFinder, type Pin } from './geo'
import './globe.css'

const FULL = 'M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4'
const LEAVE = 'M6 2v4H2M14 6h-4V2M10 14v-4h4M2 10h4v4'

export default function GlobePanel({ rows, clock, online, bar, pulse, minutes, beat, site, onVisitor }: { rows: Row[]; clock: number; online: number; bar: ReactNode; pulse: string; minutes: number[]; beat: number; site: string; onVisitor?: (v: string) => void }) {
  const root = useRef<HTMLDivElement>(null)
  const full = useFullscreen(root)
  const [open, setOpen] = useState<Open | null>(null)
  const [mode, setMode] = useState<MapMode>(readMap)
  const chooseMap = (m: MapMode) => {
    setMode(m)
    keepMap(m)
  }
  // The pins change only when someone arrives, leaves or moves on, not with every tick of the clock.
  // The cities' places come in their own small chunk; a pin moves onto its city when they are here.
  const [find, setFind] = useState<CityFinder>()
  useEffect(() => {
    let on = true
    void import('./cities').then((m) => on && setFind(() => m.cityAt))
    return () => {
      on = false
    }
  }, [])
  const found = pinsOf(rows, find)
  const sig = `${find ? 1 : 0}|${found.map((p) => p.sig).join()}`
  // eslint-disable-next-line react-hooks/exhaustive-deps -- sig is the pins' content
  const pins = useMemo<Pin[]>(() => found, [sig])
  const tint = useMemo(() => tintOf(pins), [pins])
  // Where the spot is is kept in `open`, so the popover stays on it after the last person has left.
  const sel = useMemo<Pick | null>(() => (open ? { key: open.key, lat: open.lat, lon: open.lon } : null), [open])
  const here = open ? rows.find((r) => r.key === open.key) : undefined
  const close = useCallback(() => setOpen(null), [])
  // A marker zooming cannot split opens as a list of its people; the spot it sits at is its newest visitor's.
  const crowdAt = (keys: string[]) => {
    const top = pins.filter((x) => keys.includes(x.key)).sort((a, b) => b.last - a.last)[0]
    if (top) setOpen({ key: top.key, cc: top.cc, city: top.city, lat: top.lat, lon: top.lon, crowd: keys })
  }
  const crowd = open?.crowd ? rows.filter((r) => open.crowd?.includes(r.key)) : undefined
  const at = (key: string) => {
    const p = pins.find((x) => x.key === key)
    if (p) setOpen({ key, cc: p.cc, city: p.city, lat: p.lat, lon: p.lon })
  }
  const label = full.on ? copy.exitFullscreen : copy.fullscreen
  const Stage = mode === '2d' ? GlobeFlat : GlobeStage
  return (
    <div className="liveview gwrap" ref={root}>
      <section className="mk-card gcard">
        <div className="lhead">
          <span className="gchip">
            <span className={`mk-pulse ${pulse}`} />
            <span className="lt">{copy.live}</span>
          </span>
          {bar}
          <span className="gcount">
            <b><Tick n={online} /></b>
            {copy.onlineWord}
          </span>
          <div className="gmode">
            <SegmentedSwitch id="globe-mode" label={copy.mapView} value={mode} onChange={chooseMap} items={[{ value: '3d', label: copy.view3d }, { value: '2d', label: copy.view2d }]} />
          </div>
          <button type="button" className="gfs" aria-label={label} title={label} onClick={full.toggle}>
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={full.on ? LEAVE : FULL} />
            </svg>
          </button>
        </div>
        <Stage pins={pins} tint={tint} people={online} sel={sel} full={full.on} onPick={at} onCrowd={crowdAt}>
          {open && <GlobePopover key={open.crowd ? `crowd:${open.key}` : open.key} open={open} row={here} crowd={crowd} clock={clock} site={site} onVisitor={onVisitor} onClose={close} onLeave={() => { close(); if (full.on) full.toggle() }} />}
        </Stage>
        <button type="button" className="gclose" aria-label={copy.exitFullscreen} title={copy.exitFullscreen} onClick={full.toggle}>
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>
        {full.on && (
          <>
            <div className="gfloat">
              <GlobeHead online={online} minutes={minutes} beat={beat} />
            </div>
            <GlobeNew rows={rows} clock={clock} onPick={(r) => at(r.key)} />
          </>
        )}
      </section>
      <section className="mk-card groomcard">
        <div className="lhead">
          <span className="lt">{copy.rooms}</span>
        </div>
        <GlobeRooms rows={rows} active={open?.key ?? null} onPick={(r) => at(r.key)} />
      </section>
      <section className="mk-card gactcard">
        <div className="lhead">
          <span className="lt">{copy.activity}</span>
        </div>
        <GlobeActivity rows={rows} clock={clock} active={open?.key ?? null} onPick={at} />
      </section>
    </div>
  )
}
