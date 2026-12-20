/**
 * Reads a latitude/longitude from what an agent pastes:
 * - plain coordinates: "43.49352, 16.26420" (also with ; or a space)
 * - degrees/minutes/seconds: 43°29'36.7"N 16°15'51.1"E
 * - Google Maps links: …/@43.4935,16.2642,17z… · …!3d43.4935!4d16.2642… · ?q= / ?query= / ?destination=
 * - Apple Maps links: ?ll= / ?q= / ?coordinate= / ?daddr= / ?destination=
 * Short share links (maps.app.goo.gl/…) only contain a code, not coordinates.
 */
export type LatLng = { lat: number; lng: number }

const valid = (lat: number, lng: number): LatLng | null =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null

export function parseCoordinates(input: string): LatLng | null {
  let text = input.trim()
  if (!text) return null
  try {
    text = decodeURIComponent(text)
  } catch {
    // not URI-encoded
  }

  const num = String.raw`(-?\d{1,3}(?:\.\d+)?)`
  const patterns = [
    new RegExp(String.raw`!3d${num}!4d${num}`), // Google place data: exact pin
    new RegExp(String.raw`[?&](?:q|query|ll|sll|daddr|destination|coordinate|center)=${num}\s*,\s*${num}`),
    new RegExp(String.raw`@${num},${num}`), // Google map centre
    new RegExp(String.raw`^${num}\s*[,;\s]\s*${num}$`),
  ]
  for (const re of patterns) {
    const m = text.match(re)
    if (m) return valid(Number(m[1]), Number(m[2]))
  }

  const dms = text.match(
    /(\d{1,3})°\s*(\d{1,2})['′]\s*([\d.]+)["″]?\s*([NS])[\s,]+(\d{1,3})°\s*(\d{1,2})['′]\s*([\d.]+)["″]?\s*([EW])/i,
  )
  if (dms) {
    const deg = (d: string, m: string, s: string, h: string) =>
      (Number(d) + Number(m) / 60 + Number(s) / 3600) * (/[SW]/i.test(h) ? -1 : 1)
    return valid(deg(dms[1], dms[2], dms[3], dms[4]), deg(dms[5], dms[6], dms[7], dms[8]))
  }
  return null
}
