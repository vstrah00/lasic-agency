/**
 * The area our custom map covers and how latitude/longitude become positions on it.
 * Shared by the map builder script and the map components.
 *
 * CORE_BOUNDS is the agency's area (Trogir, Čiovo, Okrug): zoom levels are measured against it,
 * so maps look the same whatever the map file covers. MAP_BOUNDS is what the map file shows:
 * the core plus land to the north (airport, Kaštela) and sea to the south, so tall phone screens
 * are filled with real map instead of empty space. Changing either: `npm run build:map`.
 *
 * Projection: equirectangular around the box's centre — for an area this size the
 * distortion is far below a pixel.
 */
export const CORE_BOUNDS = {
  south: 43.472,
  north: 43.537,
  west: 16.195,
  east: 16.352,
} as const

export const MAP_BOUNDS = {
  south: 43.432,
  north: 43.592,
  west: CORE_BOUNDS.west,
  east: CORE_BOUNDS.east,
} as const

/** Map units. The generated SVG uses `viewBox="0 0 MAP_WIDTH MAP_HEIGHT"`. 1 unit ≈ 4.2 m. */
export const MAP_WIDTH = 3000

const LAT0 = ((MAP_BOUNDS.south + MAP_BOUNDS.north) / 2) * (Math.PI / 180)
const KX = MAP_WIDTH / (MAP_BOUNDS.east - MAP_BOUNDS.west)
const KY = KX / Math.cos(LAT0)

export const MAP_HEIGHT = Math.round((MAP_BOUNDS.north - MAP_BOUNDS.south) * KY)

export const MAP_IMAGE = '/map/trogir-okrug.svg'

export function project(lat: number, lng: number): { x: number; y: number } {
  return { x: (lng - MAP_BOUNDS.west) * KX, y: (MAP_BOUNDS.north - lat) * KY }
}

export function unproject(x: number, y: number): { lat: number; lng: number } {
  return { lat: MAP_BOUNDS.north - y / KY, lng: MAP_BOUNDS.west + x / KX }
}

export const isInArea = (lat?: number | null, lng?: number | null): boolean =>
  lat != null &&
  lng != null &&
  lat >= MAP_BOUNDS.south &&
  lat <= MAP_BOUNDS.north &&
  lng >= MAP_BOUNDS.west &&
  lng <= MAP_BOUNDS.east

/** The core area as a box in map units (zoom levels are relative to fitting this box). */
export const CORE_BOX = (() => {
  const nw = project(CORE_BOUNDS.north, CORE_BOUNDS.west)
  const se = project(CORE_BOUNDS.south, CORE_BOUNDS.east)
  return { x: nw.x, y: nw.y, w: se.x - nw.x, h: se.y - nw.y }
})()
