import Link from 'next/link'
import React from 'react'

import { type Locale, fill, localePath, plural } from '@/i18n/config'
import { getMessages, type Messages } from '@/i18n/messages'
import {
  formatArea,
  formatDistance,
  formatPpm,
  formatPrice,
  isNew,
  relativeDay,
} from '@/lib/properties/format'
import type { Media as MediaDoc, Property } from '@/payload-types'
import { cn } from '@/utilities/ui'

import { CardPhotos } from './CardPhotos'
import { PropertyPlaceholder } from './PropertyPlaceholder'

export type PropertyCardData = Pick<
  Property,
  | 'id'
  | 'title'
  | 'slug'
  | 'type'
  | 'price'
  | 'pricePerM2'
  | 'size'
  | 'bedrooms'
  | 'distanceToSea'
  | 'location'
  | 'gallery'
  | 'publishedAt'
  | 'availability'
  | 'construction'
  | 'streetView'
>

export function Badge({
  children,
  tone = 'light',
}: {
  children: React.ReactNode
  tone?: 'light' | 'primary' | 'dark'
}) {
  return (
    <span
      className={cn(
        'rounded-md px-2 py-1 text-xs font-semibold',
        tone === 'primary' && 'bg-primary text-primary-foreground',
        tone === 'dark' && 'bg-zinc-900 text-white',
        tone === 'light' && 'bg-white text-zinc-900',
      )}
    >
      {children}
    </span>
  )
}

export const coverOf = (gallery: Property['gallery']): MediaDoc | undefined =>
  gallery?.find((g): g is MediaDoc => typeof g === 'object' && g !== null)

export const bedroomsLabel = (p: Pick<Property, 'bedrooms' | 'type'>, locale: Locale, t: Messages) => {
  if (p.bedrooms == null || p.type === 'land' || p.type === 'commercial') return null
  return p.bedrooms === 0 ? t.card.studio : plural(locale, p.bedrooms, t.card.beds)
}

export function PropertyCard({
  property: p,
  locale,
  priority,
}: {
  property: PropertyCardData
  locale: Locale
  priority?: boolean
}) {
  const t = getMessages(locale)
  // Up to 6 photos on the card; the listing page shows them all.
  const photos = (p.gallery ?? []).filter((g): g is MediaDoc => typeof g === 'object' && g !== null).slice(0, 6)
  const location = typeof p.location === 'object' ? p.location : null
  const specs = [
    formatArea(p.size, locale),
    bedroomsLabel(p, locale, t),
    p.distanceToSea != null ? fill(t.card.toSea, { d: formatDistance(p.distanceToSea, locale) }) : null,
  ].filter(Boolean) as string[]

  return (
    <article className="relative flex w-full flex-col overflow-hidden rounded-xl border bg-background transition-shadow hover:shadow-md has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-primary">
      {(() => {
        const href = localePath(locale, `/properties/${p.slug}`)
        const badges = (
          <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap gap-1.5">
            {isNew(p.publishedAt) && <Badge tone="primary">{t.card.new}</Badge>}
            {p.availability === 'reserved' && <Badge tone="dark">{t.card.reserved}</Badge>}
            {p.construction === 'under-construction' && <Badge>{t.card.underConstruction}</Badge>}
            {p.streetView?.image ? <Badge>{t.card.streetView}</Badge> : null}
          </div>
        )
        return photos.length ? (
          <CardPhotos photos={photos} href={href} text={t.gallery} priority={priority}>
            {badges}
          </CardPhotos>
        ) : (
          <div className="relative aspect-[4/3] overflow-hidden bg-muted">
            <PropertyPlaceholder type={p.type} seed={p.id} />
            {badges}
          </div>
        )
      })()}

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <span className="text-xl font-bold tracking-tight">{formatPrice(p.price, locale)}</span>
          <span className="text-sm font-medium text-muted-foreground">{formatPpm(p.pricePerM2, locale)}</span>
        </div>
        <h3 className="text-[15px] font-medium leading-snug">
          <Link
            href={localePath(locale, `/properties/${p.slug}`)}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {p.title}
          </Link>
        </h3>
        {location && <p className="text-sm text-muted-foreground">{location.name}</p>}
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 border-t pt-2 text-[13px] text-foreground/80">
          {specs.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <p className="mt-auto pt-1 text-xs text-muted-foreground">
          {p.publishedAt ? fill(t.card.listed, { when: relativeDay(p.publishedAt, locale) }) : ''}
        </p>
      </div>
    </article>
  )
}
