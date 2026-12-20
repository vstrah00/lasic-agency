import type { Where } from 'payload'

import { toSearchText } from '../../utilities/slugifyHr'
import { DEFAULT_SORT, SORTS, type SortValue } from './options'

/**
 * Everything the search page can filter on. All of it lives in the URL, so any
 * search can be bookmarked or shared, and the page works without JavaScript.
 */
export type PropertyFilters = {
  q: string
  deal: string
  type: string[]
  area: string[]
  location: string[]
  priceMin: string
  priceMax: string
  ppmMin: string
  ppmMax: string
  sizeMin: string
  sizeMax: string
  beds: string
  seaMax: string
  features: string[]
  construction: string[]
  listed: string
}

export type ResultsView = 'list' | 'map'

export type PropertySearch = { filters: PropertyFilters; sort: SortValue; page: number; view: ResultsView }

export type RawSearchParams = Record<string, string | string[] | undefined>

export const EMPTY_FILTERS: PropertyFilters = {
  q: '',
  deal: 'sale',
  type: [],
  area: [],
  location: [],
  priceMin: '',
  priceMax: '',
  ppmMin: '',
  ppmMax: '',
  sizeMin: '',
  sizeMax: '',
  beds: '',
  seaMax: '',
  features: [],
  construction: [],
  listed: '',
}

const LIST_KEYS = ['type', 'area', 'location', 'features', 'construction'] as const
const TEXT_KEYS = Object.keys(EMPTY_FILTERS).filter(
  (k) => !(LIST_KEYS as readonly string[]).includes(k),
) as Exclude<keyof PropertyFilters, (typeof LIST_KEYS)[number]>[]

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''
const all = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v : v ? [v] : []).flatMap((s) => s.split(',')).filter(Boolean)

export function parseSearch(params: RawSearchParams): PropertySearch {
  const filters = { ...EMPTY_FILTERS }
  for (const key of TEXT_KEYS) filters[key] = first(params[key]).trim()
  for (const key of LIST_KEYS) filters[key] = all(params[key])
  if (!filters.deal) filters.deal = 'sale'

  const sortParam = first(params.sort)
  const sort = (SORTS.find((s) => s.value === sortParam)?.value ?? DEFAULT_SORT) as SortValue
  const page = Math.max(1, Number.parseInt(first(params.page), 10) || 1)
  const view: ResultsView = first(params.view) === 'map' ? 'map' : 'list'
  return { filters, sort, page, view }
}

/** Builds a query string. Empty values and defaults are left out to keep URLs short. */
export function toQueryString(
  filters: PropertyFilters,
  { sort = DEFAULT_SORT, page = 1, view = 'list' }: { sort?: SortValue; page?: number; view?: ResultsView } = {},
): string {
  const p = new URLSearchParams()
  for (const key of TEXT_KEYS) {
    const v = filters[key]
    if (!v || (key === 'deal' && v === 'sale')) continue
    p.set(key, v)
  }
  for (const key of LIST_KEYS) for (const v of filters[key]) p.append(key, v)
  if (sort !== DEFAULT_SORT) p.set('sort', sort)
  if (page > 1) p.set('page', String(page))
  if (view === 'map') p.set('view', 'map')
  const s = p.toString()
  return s ? `?${s}` : ''
}

const num = (v: string) => {
  const n = Number(v.replace(/[^\d.]/g, ''))
  return v !== '' && Number.isFinite(n) ? n : undefined
}

const range = (field: string, min?: number, max?: number): Where | null => {
  if (min === undefined && max === undefined) return null
  return {
    [field]: {
      ...(min !== undefined ? { greater_than_equal: min } : {}),
      ...(max !== undefined ? { less_than_equal: max } : {}),
    },
  }
}

export function buildWhere(filters: PropertyFilters): Where {
  const and: Where[] = [{ availability: { not_equals: 'sold' } }, { deal: { equals: filters.deal } }]

  if (filters.type.length) and.push({ type: { in: filters.type } })
  // Area (municipality) and settlement are alternatives: "anywhere in Okrug" OR "in Mastrinka".
  const places: Where[] = []
  if (filters.area.length) places.push({ 'location.municipality': { in: filters.area } })
  if (filters.location.length) places.push({ 'location.slug': { in: filters.location } })
  if (places.length) and.push(places.length === 1 ? places[0] : { or: places })
  if (filters.construction.length) and.push({ construction: { in: filters.construction } })
  // `all` = must have every selected feature. (An `and` of `in` conditions returns nothing on SQL databases.)
  if (filters.features.length) and.push({ features: { all: filters.features } })

  const ranges = [
    range('price', num(filters.priceMin), num(filters.priceMax)),
    range('pricePerM2', num(filters.ppmMin), num(filters.ppmMax)),
    range('size', num(filters.sizeMin), num(filters.sizeMax)),
    range('bedrooms', num(filters.beds)),
    range('distanceToSea', undefined, num(filters.seaMax)),
  ]
  for (const r of ranges) if (r) and.push(r)

  const days = num(filters.listed)
  if (days) {
    and.push({
      publishedAt: { greater_than_equal: new Date(Date.now() - days * 86_400_000).toISOString() },
    })
  }

  // Every word must appear somewhere in the listing's accent-free search text.
  for (const word of toSearchText(filters.q).split(' ').filter(Boolean)) {
    and.push({ searchText: { like: word } })
  }

  return { and }
}

export const sortFor = (sort: SortValue): string[] => [
  ...(SORTS.find((s) => s.value === sort)?.sort ?? SORTS[0].sort),
]

/** How many filters are active (for the mobile "Filters (3)" button and "Reset"). */
export function countActive(f: PropertyFilters): number {
  let n = 0
  for (const key of TEXT_KEYS) if (f[key] && !(key === 'deal' && f[key] === 'sale')) n++
  for (const key of LIST_KEYS) n += f[key].length
  return n
}
