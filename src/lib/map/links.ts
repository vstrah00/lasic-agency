/**
 * Links that open directions to a property in the visitor's maps app.
 * Built from the listing's pin position — agents never enter links by hand.
 *
 * Google: https://developers.google.com/maps/documentation/urls/get-started (opens the app on phones)
 * Apple:  https://developer.apple.com/documentation/mapkit/unified-map-urls (iOS 18.4+ / macOS 15.4+)
 * Both start from the visitor's current location when no start point is given.
 */
const coord = (lat: number, lng: number) => `${lat.toFixed(6)},${lng.toFixed(6)}`

export const googleMapsDirections = (lat: number, lng: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${coord(lat, lng)}`

export const appleMapsDirections = (lat: number, lng: number) =>
  `https://maps.apple.com/directions?destination=${coord(lat, lng)}`

export type DirectionsLinks = { google: string; apple: string }

export const directionsLinks = (lat: number, lng: number): DirectionsLinks => ({
  google: googleMapsDirections(lat, lng),
  apple: appleMapsDirections(lat, lng),
})
