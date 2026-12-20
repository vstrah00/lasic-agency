import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { draftMode } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import React, { cache } from 'react'

import { AreaMap } from '@/components/map/AreaMap'
import { DirectionsLinks } from '@/components/map/DirectionsLinks'
import { Media } from '@/components/Media'
import { Badge, bedroomsLabel, coverOf } from '@/components/properties/PropertyCard'
import { ListingGallery, type GalleryText } from '@/components/properties/ListingGallery'
import { PropertyPlaceholder } from '@/components/properties/PropertyPlaceholder'
import RichText from '@/components/RichText'
import { site } from '@/config/site'
import { LOCALES, type Locale, fill, isLocale, localePath } from '@/i18n/config'
import { getMessages } from '@/i18n/messages'
import { isInArea } from '@/lib/map/area'
import { directionsLinks } from '@/lib/map/links'
import { publicPosition } from '@/lib/map/position'
import { formatArea, formatDistance, formatPpm, formatPrice, relativeDay } from '@/lib/properties/format'
import type { Media as MediaDoc } from '@/payload-types'

export const dynamic = 'force-dynamic'

const getProperty = cache(async (slug: string, locale: Locale) => {
  const { isEnabled: draft } = await draftMode()
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'properties',
    locale,
    where: { slug: { equals: slug } },
    draft,
    overrideAccess: draft,
    depth: 2,
    limit: 1,
  })
  return result.docs[0] ?? null
})

export default async function PropertyPage({ params }: PageProps<'/[locale]/properties/[slug]'>) {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const p = await getProperty(decodeURIComponent(slug), locale)
  if (!p) notFound()
  const t = getMessages(locale)
  const L = t.listing

  const location = typeof p.location === 'object' ? p.location : null
  const photos = (p.gallery ?? []).filter((g): g is MediaDoc => typeof g === 'object' && g !== null)
  const street = typeof p.streetView?.image === 'object' ? p.streetView.image : null
  const floor =
    p.floor == null
      ? null
      : (() => {
          const f = p.floor === 0 ? L.groundFloor : fill(L.floorN, { n: p.floor })
          return p.floorsInBuilding ? fill(L.floorOf, { floor: f, total: p.floorsInBuilding }) : f
        })()

  const facts: [string, string | null][] = [
    [L.type, t.options.types[p.type][0]],
    [p.type === 'land' ? L.plotArea : L.livingArea, formatArea(p.size, locale)],
    [L.ppm, formatPpm(p.pricePerM2, locale)],
    [L.bedrooms, bedroomsLabel(p, locale, t)],
    [L.bathrooms, p.bathrooms != null ? String(p.bathrooms) : null],
    [L.floor, floor],
    [L.plot, p.plotSize && p.type !== 'land' ? formatArea(p.plotSize, locale) : null],
    [L.seaDistance, p.distanceToSea != null ? formatDistance(p.distanceToSea, locale) : null],
    [L.yearBuilt, p.yearBuilt ? String(p.yearBuilt) : null],
    [L.building, p.construction ? t.options.construction[p.construction] : null],
    [L.energy, p.energyClass ?? null],
  ]

  const contactHref = site.email
    ? `mailto:${site.email}?subject=${encodeURIComponent(fill(L.viewingSubject, { title: p.title, ref: p.reference ?? String(p.id) }))}`
    : null
  // The exact pin, or the settlement centre when the agent chose to hide the exact location.
  const position = publicPosition(p)
  const exact = p.exactLocation !== false

  return (
    <div className="bg-muted/50 pb-16">
      <div className="container py-6 lg:py-8">
        <nav aria-label={L.breadcrumb} className="mb-4 text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href={localePath(locale, '/properties')} className="hover:text-foreground">
                {L.properties}
              </Link>
            </li>
            {location?.slug && (
              <>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href={localePath(locale, `/properties?location=${location.slug}`)} className="hover:text-foreground">
                    {location.name}
                  </Link>
                </li>
              </>
            )}
          </ol>
        </nav>

        <Gallery photos={photos} type={p.type} seed={p.id} title={p.title} soon={L.photosSoon} text={t.gallery} />
        <PhotoCredits label={L.photoCredits} photos={[...photos, ...(street ? [street] : [])]} />

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-8">
            <header>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {p.availability !== 'available' && <Badge tone="dark">{t.options.availability[p.availability]}</Badge>}
                {p.construction === 'under-construction' && <Badge tone="primary">{t.card.underConstruction}</Badge>}
              </div>
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{p.title}</h1>
              <p className="mt-1.5 text-muted-foreground">
                {[exact ? p.address : null, location?.name].filter(Boolean).join(', ')}
              </p>
              {/* Phones/tablets: price right under the title (the price box comes only at the end of the page there) */}
              <p className="mt-3 flex flex-wrap items-baseline gap-x-2 lg:hidden">
                <span className="text-2xl font-bold tracking-tight">{formatPrice(p.price, locale)}</span>
                <span className="text-sm font-medium text-muted-foreground">{formatPpm(p.pricePerM2, locale)}</span>
              </p>
            </header>

            <section aria-labelledby="facts">
              <h2 id="facts" className="sr-only">
                {L.facts}
              </h2>
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3">
                {facts
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="bg-background p-4">
                      <dt className="text-xs font-medium text-muted-foreground">{k}</dt>
                      <dd className="mt-1 font-semibold">{v}</dd>
                    </div>
                  ))}
              </dl>
            </section>

            {!!p.features?.length && (
              <section aria-labelledby="features">
                <h2 id="features" className="mb-3 text-lg font-semibold">
                  {L.features}
                </h2>
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm">
                      <svg viewBox="0 0 24 24" className="size-4 text-primary" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                        <path d="M5 12l5 5L20 7" />
                      </svg>
                      {t.options.features[f]}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {p.description && (
              <section aria-labelledby="description">
                <h2 id="description" className="mb-3 text-lg font-semibold">
                  {L.description}
                </h2>
                <RichText data={p.description} enableGutter={false} className="max-w-none" />
              </section>
            )}

            {street && (
              <section aria-labelledby="street-view">
                <h2 id="street-view" className="mb-3 text-lg font-semibold">
                  {L.streetView}
                </h2>
                <figure className="overflow-hidden rounded-xl border bg-background">
                  <div className="relative aspect-[16/9]">
                    <Media resource={street} fill imgClassName="object-cover" size="(max-width: 1024px) 100vw, 800px" />
                    {p.streetView?.isRender && (
                      <span className="absolute left-3 top-3">
                        <Badge tone="dark">{L.render}</Badge>
                      </span>
                    )}
                  </div>
                  {p.streetView?.caption && (
                    <figcaption className="p-3 text-sm text-muted-foreground">{p.streetView.caption}</figcaption>
                  )}
                </figure>
              </section>
            )}

            {position && (
              <section aria-labelledby="location">
                <h2 id="location" className="mb-3 text-lg font-semibold">
                  {L.location}
                </h2>
                <AreaMap
                  pins={[{ id: p.id, lat: position.lat, lng: position.lng, label: '', title: p.title }]}
                  places={
                    location && isInArea(location.latitude, location.longitude)
                      ? [{ name: location.name, lat: location.latitude as number, lng: location.longitude as number }]
                      : []
                  }
                  focus={{ lat: position.lat, lng: position.lng, zoom: position.exact ? 5 : 3 }}
                  selectable={false}
                  text={t.map}
                  className="h-72 md:h-96"
                />
                {!position.exact && <p className="mt-2 text-sm text-muted-foreground">{t.map.approximate}</p>}
                <DirectionsLinks links={directionsLinks(position.lat, position.lng)} text={t.map} className="mt-4 max-w-md" />
              </section>
            )}
          </div>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-xl border bg-background p-5">
              <p className="text-3xl font-bold tracking-tight">{formatPrice(p.price, locale)}</p>
              <p className="mt-1 text-sm font-medium text-muted-foreground">{formatPpm(p.pricePerM2, locale)}</p>
              <div className="mt-5 flex flex-col gap-2">
                {contactHref ? (
                  <a
                    href={contactHref}
                    className="inline-flex h-11 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                  >
                    {L.viewing}
                  </a>
                ) : (
                  <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">{L.contactSoon}</p>
                )}
                {site.phone && (
                  <a
                    href={`tel:${site.phone.replace(/\s/g, '')}`}
                    className="inline-flex h-11 items-center justify-center rounded-lg border text-sm font-semibold hover:bg-muted"
                  >
                    {fill(L.call, { phone: site.phone })}
                  </a>
                )}
                {p.virtualTourUrl && (
                  <a
                    href={p.virtualTourUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center justify-center rounded-lg border text-sm font-semibold hover:bg-muted"
                  >
                    {L.tour}
                  </a>
                )}
              </div>
              <dl className="mt-5 space-y-1 border-t pt-4 text-sm text-muted-foreground">
                {p.reference && (
                  <div className="flex justify-between gap-4">
                    <dt>{L.reference}</dt>
                    <dd className="font-medium text-foreground">{p.reference}</dd>
                  </div>
                )}
                {p.publishedAt && (
                  <div className="flex justify-between gap-4">
                    <dt>{L.listed}</dt>
                    <dd className="font-medium text-foreground">{relativeDay(p.publishedAt, locale)}</dd>
                  </div>
                )}
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

/** "Photos: Kris Sliver · CC BY-SA 3.0 · Unsplash" — required for Creative Commons photos. */
function PhotoCredits({ label, photos }: { label: string; photos: MediaDoc[] }) {
  const seen = new Set<string>()
  const credits = photos.filter((m) => {
    if (!m.credit || seen.has(m.credit)) return false
    seen.add(m.credit)
    return true
  })
  if (!credits.length) return null
  return (
    <p className="mt-2 text-xs text-muted-foreground">
      {label}:{' '}
      {credits.map((m, i) => (
        <React.Fragment key={m.id}>
          {i > 0 && ' · '}
          {m.creditUrl ? (
            <a href={m.creditUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-foreground hover:underline">
              {m.credit}
            </a>
          ) : (
            m.credit
          )}
        </React.Fragment>
      ))}
    </p>
  )
}

function Gallery({
  photos,
  type,
  seed,
  title,
  soon,
  text,
}: {
  photos: MediaDoc[]
  type: string
  seed: number
  title: string
  soon: string
  text: GalleryText
}) {
  if (!photos.length) {
    return (
      <div className="relative aspect-[16/7] overflow-hidden rounded-xl border">
        <PropertyPlaceholder type={type} seed={seed} />
        <span className="absolute bottom-3 left-3 rounded-md bg-white/90 px-2 py-1 text-xs font-medium text-zinc-700">
          {soon}
        </span>
      </div>
    )
  }
  return <ListingGallery photos={photos} title={title} text={text} />
}

export async function generateMetadata({ params }: PageProps<'/[locale]/properties/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) return {}
  const p = await getProperty(decodeURIComponent(slug), locale)
  if (!p) return { title: `${getMessages(locale).listing.notFound} | ${site.name}` }
  const cover = coverOf(p.gallery)
  return {
    title: `${p.title} — ${formatPrice(p.price, locale)} | ${site.name}`,
    description: p.summary ?? undefined,
    openGraph: cover?.url ? { images: [{ url: cover.url }] } : undefined,
    alternates: {
      canonical: localePath(locale, `/properties/${p.slug}`),
      languages: Object.fromEntries(LOCALES.map((l) => [l, localePath(l, `/properties/${p.slug}`)])),
    },
  }
}
