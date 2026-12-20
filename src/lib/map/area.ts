/**
 * The area our custom map covers (Trogir, Čiovo, Okrug) and how latitude/longitude
 * become positions on it. Shared by the map builder script and the map component.
 *
 * Projection: equirectangular around the box's centre — for a 13 km wide area the
 * distortion is far below a pixel.
 */
export const MAP_BOUNDS = {
  south: 43.472,
  north: 43.537,
  west: 16.195,
  east: 16.352,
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
