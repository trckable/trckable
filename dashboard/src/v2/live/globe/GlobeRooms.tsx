// Rooms: one for every page somebody is on right now, with the faces of the people on it. The pages nobody is on are not
// listed. A visitor who moves to another page has their face move to that room. A face opens the same card a pin does.
import { useMemo } from 'react'
import type { Row } from '../../../features/live/model'
import { countryName } from '../../../lib/format'
import { nameOf } from '../../../lib/visitor'
import { copy } from '../copy'
import { GlobeFace } from './GlobeFace'
import { roomsOf } from './rooms'

/** The most faces a room shows; the rest are counted. */
export const FACES = 8

export function GlobeRooms({ rows, active, onPick }: { rows: Row[]; active: string | null; onPick: (r: Row) => void }) {
  const rooms = useMemo(() => roomsOf(rows), [rows])
  return (
    <div className="grooms">
      {rooms.length === 0 && <p className="mk-quiet gempty">{copy.roomsEmpty}</p>}
      {rooms.map((room) => (
        <div key={room.path} className="groom">
          <div className="groom-top">
            <code className="mono" title={room.path}>{room.path}</code>
            <b>{room.rows.length}</b>
          </div>
          <div className="groom-faces">
            {room.rows.slice(0, FACES).map((r) => (
              <button key={r.key} type="button" className={`groom-face${active === r.key ? ' on' : ''}`} aria-label={r.visitor ? nameOf(r.visitor) : [r.city, r.country ? countryName(r.country) : ''].filter(Boolean).join(', ')} onClick={() => onPick(r)}>
                <GlobeFace visitor={r.visitor} country={r.country} size={26} />
              </button>
            ))}
            {room.rows.length > FACES && <span className="mk-quiet groom-more">{copy.plus(room.rows.length - FACES)}</span>}
          </div>
        </div>
      ))}
    </div>
  )
}
