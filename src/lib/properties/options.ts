/**
 * Shared option lists for the Properties collection and the public search UI.
 * Keep values stable: they are stored in the database and used in URLs.
 */

export const PROPERTY_TYPES = [
  { label: 'Apartment', plural: 'Apartments', value: 'apartment' },
  { label: 'House', plural: 'Houses', value: 'house' },
  { label: 'Villa', plural: 'Villas', value: 'villa' },
  { label: 'Land', plural: 'Land', value: 'land' },
  { label: 'Commercial', plural: 'Commercial', value: 'commercial' },
] as const

export const DEALS = [
  { label: 'For sale', value: 'sale' },
  { label: 'For rent', value: 'rent' },
] as const

export const AVAILABILITY = [
  { label: 'Available', value: 'available' },
  { label: 'Reserved', value: 'reserved' },
  { label: 'Sold', value: 'sold' },
] as const

export const CONSTRUCTION = [
  { label: 'Existing building', value: 'existing' },
  { label: 'New build (finished)', value: 'new-build' },
  { label: 'Under construction', value: 'under-construction' },
  { label: 'Off-plan', value: 'off-plan' },
] as const

export const FEATURES = [
  { label: 'Sea view', value: 'sea-view' },
  { label: 'Pool', value: 'pool' },
  { label: 'Parking', value: 'parking' },
  { label: 'Garage', value: 'garage' },
  { label: 'Terrace', value: 'terrace' },
  { label: 'Balcony', value: 'balcony' },
  { label: 'Garden', value: 'garden' },
  { label: 'Elevator', value: 'elevator' },
  { label: 'Air conditioning', value: 'air-conditioning' },
  { label: 'Furnished', value: 'furnished' },
] as const

export const ENERGY_CLASSES = ['A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'].map((v) => ({
  label: v,
  value: v,
}))

export const MUNICIPALITIES = [
  { label: 'Trogir', value: 'trogir' },
  { label: 'Okrug', value: 'okrug' },
  { label: 'Other', value: 'other' },
] as const

/** Sort options shown as pill buttons on the search page (design B's sort row). */
export const SORTS = [
  { label: 'Newest', title: 'Newest first', value: 'newest', sort: ['-publishedAt', '-createdAt'] },
  { label: 'Oldest', title: 'Oldest first', value: 'oldest', sort: ['publishedAt', 'createdAt'] },
  { label: 'Price ↑', title: 'Price, low to high', value: 'price_asc', sort: ['price'] },
  { label: 'Price ↓', title: 'Price, high to low', value: 'price_desc', sort: ['-price'] },
  { label: '€/m² ↑', title: 'Price per m², low to high', value: 'ppm_asc', sort: ['pricePerM2'] },
  { label: '€/m² ↓', title: 'Price per m², high to low', value: 'ppm_desc', sort: ['-pricePerM2'] },
  { label: 'Largest', title: 'Largest first', value: 'size_desc', sort: ['-size'] },
] as const

export type SortValue = (typeof SORTS)[number]['value']
export const DEFAULT_SORT: SortValue = 'newest'

/** "Distance to sea" filter choices, in metres. */
export const SEA_DISTANCES = [100, 300, 500, 1000] as const

export const labelOf = (
  list: readonly { label: string; value: string }[],
  value: string | null | undefined,
): string => list.find((o) => o.value === value)?.label ?? value ?? ''
