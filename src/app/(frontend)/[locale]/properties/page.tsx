import configPromise from '@payload-config'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import React from 'react'

import { AreaMap, type MapPin } from '@/components/map/AreaMap'
import { FiltersPanel, type LocationGroup } from '@/components/properties/FiltersPanel'
import { PropertyCard } from '@/components/properties/PropertyCard'
import {
  ActiveFilters,
  Pager,
  SortBar,
  TypeTabs,
  ViewToggle,
  searchHref,
} from '@/components/properties/ResultsControls'
import { site } from '@/config/site'
import { LOCALES, type Locale, fill, isLocale, localePath, plural } from '@/i18n/config'
import { getMessages } from '@/i18n/messages'
import { isInArea } from '@/lib/map/area'
import { directionsLinks } from '@/lib/map/links'
import { publicPosition } from '@/lib/map/position'
import { formatArea, formatPpm, formatPrice, shortPrice } from '@/lib/properties/format'
import { EMPTY_FILTERS, type RawSearchParams, buildWhere, parseSearch, sortFor } from '@/lib/properties/search'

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

  return (
    <div className="bg-muted/50 pb-16">
      <div className="container py-6 lg:py-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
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
          />

          <section aria-labelledby="results-heading" className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 id="results-heading" className="text-2xl font-bold tracking-tight md:text-[26px]">
                  {heading}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
                  {plural(locale, total, t.search.count)}
                  {results.totalPages > 1 &&
                    ` · ${fill(t.search.pageOf, { page: results.page ?? 1, total: results.totalPages })}`}
                </p>
              </div>
              <ViewToggle search={search} locale={locale} />
            </div>

            <div className="flex flex-col gap-3 border-y py-3 xl:flex-row xl:items-center xl:justify-between">
              <TypeTabs search={search} locale={locale} />
              <SortBar search={search} locale={locale} />
            </div>

            <ActiveFilters search={search} locale={locale} locationNames={locationNames} />

            {search.view === 'map' && (
              <div>
                <AreaMap
                  pins={pins}
                  places={locations.docs
                    .filter((l) => isInArea(l.latitude, l.longitude))
                    .map((l) => ({ name: l.name, lat: l.latitude as number, lng: l.longitude as number }))}
                  text={t.map}
                  className="h-[420px] md:h-[560px]"
                />
                {withoutLocation > 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">{fill(t.map.withoutLocation, { n: withoutLocation })}</p>
                )}
              </div>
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
          </section>
        </div>
      </div>
    </div>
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
