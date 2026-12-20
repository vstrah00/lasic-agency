import configPromise from '@payload-config'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import React from 'react'

import { AreaMap, type MapPin } from '@/components/map/AreaMap'
import { FiltersPanel, type LocationGroup } from '@/components/properties/FiltersPanel'
import { FiltersButton, FiltersUIProvider } from '@/components/properties/FiltersUI'
import { PropertyCard, coverOf } from '@/components/properties/PropertyCard'
import { ResultsSheet } from '@/components/properties/ResultsSheet'
import {
  ActiveFilters,
  Pager,
  SortBar,
  TypeTabs,
  ViewSwitch,
  ViewToggle,
  searchHref,
} from '@/components/properties/ResultsControls'
import { SortSelect } from '@/components/properties/SortSelect'
import { cn } from '@/utilities/ui'
import { site } from '@/config/site'
import { getMediaUrl } from '@/utilities/getMediaUrl'
import { LOCALES, type Locale, fill, isLocale, localePath, plural } from '@/i18n/config'
import { getMessages } from '@/i18n/messages'
import { isInArea } from '@/lib/map/area'
import { directionsLinks } from '@/lib/map/links'
import { publicPosition } from '@/lib/map/position'
import { formatArea, formatPpm, formatPrice, shortPrice } from '@/lib/properties/format'
import { SORTS } from '@/lib/properties/options'
import {
  EMPTY_FILTERS,
  type RawSearchParams,
  buildWhere,
  countActive,
  parseSearch,
  sortFor,
} from '@/lib/properties/search'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 12
const MAP_LIMIT = 500

export default async function PropertiesPage({ params, searchParams }: PageProps<'/[locale]/properties'>) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getMessages(locale)
  const search = parseSearch((await searchParams) as RawSearchParams)
  const payload = await getPayload({ config: configPromise })
  const where = buildWhere(search.filters)

  const [results, locations, mapResults] = await Promise.all([
    payload.find({
      collection: 'properties',
      locale,
      where,
      sort: sortFor(search.sort),
      page: search.page,
      limit: PAGE_SIZE,
      depth: 1,
      overrideAccess: false,
      select: {
        title: true,
        slug: true,
        type: true,
        price: true,
        pricePerM2: true,
        size: true,
        bedrooms: true,
        distanceToSea: true,
        location: true,
        gallery: true,
        publishedAt: true,
        availability: true,
        construction: true,
        streetView: true,
      },
    }),
    payload.find({
      collection: 'locations',
      sort: ['order', 'name'],
      depth: 0,
      pagination: false,
      select: { name: true, slug: true, municipality: true, latitude: true, longitude: true },
    }),
    search.view === 'map'
      ? payload.find({
          collection: 'properties',
          locale,
          where,
          sort: sortFor(search.sort),
          limit: MAP_LIMIT,
          depth: 1,
          overrideAccess: false,
          select: {
            title: true,
            slug: true,
            price: true,
            pricePerM2: true,
            size: true,
            location: true,
            latitude: true,
            longitude: true,
            exactLocation: true,
            gallery: true,
          },
          // Only what the pin card's small photo needs from each gallery picture
          populate: {
            media: { url: true, filename: true, alt: true, updatedAt: true, sizes: { square: { url: true, filename: true } } },
          },
        })
      : null,
  ])

  const groups: LocationGroup[] = site.areas.map((a) => ({
    area: a.value,
    label: t.areas[a.value],
    items: locations.docs
      .filter((l) => l.municipality === a.value && l.slug)
      .map((l) => ({ slug: l.slug as string, name: l.name })),
  }))
  const locationNames = Object.fromEntries(locations.docs.map((l) => [l.slug, l.name]))

  // Exact pin, or the settlement centre when the agent hides the exact location.
  const pins: MapPin[] = (mapResults?.docs ?? []).flatMap((p) => {
    const pos = publicPosition(p)
    if (!pos) return []
    const place = typeof p.location === 'object' ? p.location?.name : undefined
    const cover = coverOf(p.gallery)
    const photoSrc = cover ? getMediaUrl(cover.sizes?.square?.url || cover.url, cover.updatedAt) : ''
    return [
      {
        id: p.id,
        lat: pos.lat,
        lng: pos.lng,
        label: shortPrice(p.price),
        title: p.title,
        subtitle: [place, formatArea(p.size, locale)].filter(Boolean).join(' · '),
        price: formatPrice(p.price, locale),
        ppm: formatPpm(p.pricePerM2, locale),
        href: localePath(locale, `/properties/${p.slug}`),
        directions: directionsLinks(pos.lat, pos.lng),
        photo: photoSrc ? { src: photoSrc, alt: cover?.alt ?? '' } : undefined,
      },
    ]
  })
  const withoutLocation = (mapResults?.docs.length ?? 0) - pins.length

  const areaKey =
    search.filters.area.length === 1 && !search.filters.location.length ? search.filters.area[0] : 'all'
  const heading = fill(t.search.heading, {
    deal: t.search.deal[search.filters.deal === 'rent' ? 'rent' : 'sale'],
    area: t.search.areaIn[areaKey as keyof typeof t.search.areaIn] ?? t.search.areaIn.all,
  })
  const total = results.totalDocs

  const sortOptions = SORTS.map((s) => ({
    value: s.value,
    label: t.sorts[s.value][0],
    title: t.sorts[s.value][1],
    href: searchHref(locale, search, search.filters, { sort: s.value }),
  }))

  return (
    <FiltersUIProvider>
    <div className="bg-muted/50 pb-16">
      <div className={cn('container pt-5 lg:py-8', search.view === 'map' && 'max-lg:pt-0')}>
        <div className="flex flex-col lg:flex-row lg:items-start lg:gap-8">
          <FiltersPanel
            search={search}
            groups={groups}
            locale={locale}
            text={{
              f: t.filters,
              types: Object.fromEntries(Object.entries(t.options.types).map(([k, v]) => [k, v[0]])),
              features: t.options.features,
              construction: t.options.construction,
              anywhere: t.search.chips.anywhere,
            }}
            total={total}
          />

          <section aria-labelledby="results-heading" className="min-w-0 flex-1 space-y-4">
            {/* Map view on phones/tablets: heading only for screen readers, so the map gets the screen (the count is on the list handle) */}
            <div className={cn('flex flex-wrap items-end justify-between gap-3', search.view === 'map' && 'max-lg:sr-only')}>
              <div>
                <h1 id="results-heading" className="text-xl font-bold tracking-tight md:text-2xl lg:text-[26px]">
                  {heading}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
                  {plural(locale, total, t.search.count)}
                  {results.totalPages > 1 &&
                    ` · ${fill(t.search.pageOf, { page: results.page ?? 1, total: results.totalPages })}`}
                </p>
              </div>
              <div className="hidden lg:block">
                <ViewToggle search={search} locale={locale} />
              </div>
            </div>

            {/* Phones and tablets: one toolbar that stays at the top while scrolling (h-14: ResultsSheet counts on it) */}
            <div className="sticky top-0 z-30 -mx-4 flex h-14 items-center gap-2 border-y bg-background/95 px-4 backdrop-blur md:-mx-8 md:px-8 lg:hidden">
              <FiltersButton label={t.filters.open} active={countActive(search.filters)} />
              <SortSelect options={sortOptions} current={search.sort} label={t.search.sortNav} />
              <ViewSwitch search={search} locale={locale} />
            </div>

            {/* Types above sorting at every width (owner's wish, 2026-12-20); phones sort from the toolbar */}
            <div className="flex flex-col gap-3 lg:border-y lg:py-3">
              <TypeTabs search={search} locale={locale} />
              <div className="hidden lg:block">
                <SortBar search={search} locale={locale} />
              </div>
            </div>

            <ActiveFilters search={search} locale={locale} locationNames={locationNames} />

            {/* Phones/tablets: the map stays under the toolbar while the results sheet slides over it */}
            {search.view === 'map' && (
              <div
                id="results-map"
                className="sticky top-14 z-0 -mx-4 [--map-inset:20px] max-lg:mb-0 md:-mx-8 lg:static lg:mx-0 lg:[--map-inset:0px]"
              >
                <AreaMap
                  pins={pins}
                  places={locations.docs
                    .filter((l) => isInArea(l.latitude, l.longitude))
                    .map((l) => ({ name: l.name, lat: l.latitude as number, lng: l.longitude as number }))}
                  text={t.map}
                  className="h-[calc(100svh-20.5rem)] min-h-[300px] rounded-none border-x-0 lg:h-[560px] lg:rounded-xl lg:border-x"
                />
              </div>
            )}

            <ResultsSheet active={search.view === 'map'} count={plural(locale, total, t.search.count)} text={t.search.sheet}>
            {search.view === 'map' && withoutLocation > 0 && (
              <p className="text-xs text-muted-foreground">{fill(t.map.withoutLocation, { n: withoutLocation })}</p>
            )}

            {results.docs.length ? (
              <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {results.docs.map((p, i) => (
                  <li key={p.id} className="flex">
                    <PropertyCard property={p} locale={locale} priority={i < 3 && search.view === 'list'} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-xl border bg-background px-6 py-16 text-center">
                <h2 className="text-lg font-semibold">{t.search.empty.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{t.search.empty.body}</p>
                <Link
                  href={searchHref(locale, search, { ...EMPTY_FILTERS, deal: search.filters.deal })}
                  className="mt-5 inline-flex h-10 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted"
                >
                  {t.search.empty.action}
                </Link>
              </div>
            )}

            <Pager search={search} locale={locale} totalPages={results.totalPages} />
            </ResultsSheet>
          </section>
        </div>
      </div>
    </div>
    </FiltersUIProvider>
  )
}

export async function generateMetadata({ params }: PageProps<'/[locale]/properties'>): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = getMessages(locale)
  return {
    title: `${t.meta.searchTitle} | ${site.name}`,
    description: t.meta.searchDescription,
    alternates: {
      canonical: localePath(locale, '/properties'),
      languages: Object.fromEntries(LOCALES.map((l: Locale) => [l, localePath(l, '/properties')])),
    },
  }
}
