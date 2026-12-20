import { isInArea } from './area'

type Positioned = {
  latitude?: number | null
  longitude?: number | null
  exactLocation?: boolean | null
  location?: number | { latitude?: number | null; longitude?: number | null } | null
}

/**
 * Where the website may show a property: its own pin when the agent allows the exact location,
 * otherwise (or when no pin is set) the centre of its settlement.
 */
export function publicPosition(p: Positioned): { lat: number; lng: number; exact: boolean } | null {
  if (p.exactLocation !== false && isInArea(p.latitude, p.longitude)) {
    return { lat: p.latitude as number, lng: p.longitude as number, exact: true }
  }
  const loc = typeof p.location === 'object' ? p.location : null
  if (loc && isInArea(loc.latitude, loc.longitude)) {
    return { lat: loc.latitude as number, lng: loc.longitude as number, exact: false }
  }
  return null
}
