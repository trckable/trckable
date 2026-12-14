// Whether Live shows the globe, kept for next time in this browser. Off is the overview, today's layout.
export const GLOBE_KEY = 'trckable.live.globe'

export function readGlobe(): boolean {
  try {
    return localStorage.getItem(GLOBE_KEY) === 'on'
  } catch {
    return false
  }
}

export function keepGlobe(on: boolean) {
  try {
    localStorage.setItem(GLOBE_KEY, on ? 'on' : 'off')
  } catch {
    /* a blocked store only forgets */
  }
}

/** The globe view's map: the 3D globe or the flat 2D map, kept for next time in this browser. 3D unless 2D was chosen. */
export const MAP_KEY = 'trckable.live.map'
export type MapMode = '3d' | '2d'

export function readMap(): MapMode {
  try {
    return localStorage.getItem(MAP_KEY) === '2d' ? '2d' : '3d'
  } catch {
    return '3d'
  }
}

export function keepMap(mode: MapMode) {
  try {
    localStorage.setItem(MAP_KEY, mode)
  } catch {
    /* a blocked store only forgets */
  }
}
