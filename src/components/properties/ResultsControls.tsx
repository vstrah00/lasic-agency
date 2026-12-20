import Link from 'next/link'
import React from 'react'

import { type Locale, fill, localePath } from '@/i18n/config'
import { getMessages } from '@/i18n/messages'
import { formatDistance, formatPrice } from '@/lib/properties/format'
import { PROPERTY_TYPES, SORTS } from '@/lib/properties/options'
import {
  EMPTY_FILTERS,
  type PropertyFilters,
  type PropertySearch,
  type ResultsView,
  toQueryString,
} from '@/lib/properties/search'
import { cn } from '@/utilities/ui'

type Opts = { sort?: PropertySearch['sort']; page?: number; view?: ResultsView }

/** Link to the search page with these filters; keeps the current sort and view unless told otherwise. */
export const searchHref = (locale: Locale, search: PropertySearch, filters: PropertyFilters, opts: Opts = {}) =>
  localePath(
    locale,
    `/properties${toQueryString(filters, { sort: search.sort, view: search.view, ...opts })}`,
  )

/** Sort row as pill buttons (design B). Plain links: works without JavaScript. */
export function SortBar({ search, locale }: { search: PropertySearch; locale: Locale }) {
  const t = getMessages(locale)
  return (
    <nav aria-label={t.search.sortNav} className="flex flex-wrap items-center gap-1 text-sm">
      <span className="mr-1.5 text-muted-foreground" aria-hidden="true">
        {t.search.sortLabel}
      </span>
      {SORTS.map((s) => {
        const active = s.value === search.sort
        const [label, title] = t.sorts[s.value]
        return (
          <Link
            key={s.value}
            href={searchHref(locale, search, search.filters, { sort: s.value })}
            scroll={false}
            aria-label={title}
            aria-current={active ? 'true' : undefined}
            className={cn(
              'inline-flex h-9 items-center rounded-full px-3 font-medium whitespace-nowrap transition-colors',
              active ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
            )}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

/** Property type chips (design A). Phones and tablets: one row that scrolls sideways, edge to edge. */
export function TypeTabs({ search, locale }: { search: PropertySearch; locale: Locale }) {
  const t = getMessages(locale)
  const items = [
    { label: t.search.typeAll, value: null as string | null },
    ...PROPERTY_TYPES.map((p) => ({ label: t.options.types[p.value][1], value: p.value as string })),
  ]
  const { type } = search.filters
  return (
    <nav
      aria-label={t.search.typeNav}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:-mx-8 md:px-8 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
    >
      {items.map((it) => {
        const active = it.value ? type.length === 1 && type[0] === it.value : type.length === 0
        return (
          <Link
            key={it.label}
            href={searchHref(locale, search, { ...search.filters, type: it.value ? [it.value] : [] })}
            scroll={false}
            aria-current={active ? 'true' : undefined}
            className={cn(
              'inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors',
              active
                ? 'border-foreground bg-foreground text-background'
                : 'bg-background text-foreground/80 hover:border-foreground/40',
            )}
          >
            {it.label}
          </Link>
        )
      })}
    </nav>
  )
}

const VIEW_ICONS: Record<ResultsView, React.ReactNode> = {
  list: <path d="M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z" />,
  map: <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />,
}

/** List ⇄ Map switch (desktop). */
export function ViewToggle({ search, locale }: { search: PropertySearch; locale: Locale }) {
  const t = getMessages(locale)
  const items: { view: ResultsView; label: string; icon: React.ReactNode }[] = [
    { view: 'list', label: t.search.view.list, icon: VIEW_ICONS.list },
    { view: 'map', label: t.search.view.map, icon: VIEW_ICONS.map },
  ]
  return (
    <nav aria-label={t.search.view.label} className="flex overflow-hidden rounded-lg border bg-background">
      {items.map((it, i) => {
        const active = search.view === it.view
        return (
          <Link
            key={it.view}
            href={searchHref(locale, search, search.filters, { view: it.view, page: 1 })}
            scroll={false}
            aria-current={active ? 'true' : undefined}
            className={cn(
              'inline-flex h-10 items-center gap-2 px-3.5 text-sm font-medium',
              i > 0 && 'border-l',
              active ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true">
              {it.icon}
            </svg>
            {it.label}
          </Link>
        )
      })}
    </nav>
  )
}

/** Phone toolbar: one button that switches to the other view (“Map” while showing the list, and back). */
export function ViewSwitch({ search, locale }: { search: PropertySearch; locale: Locale }) {
  const t = getMessages(locale)
  const to: ResultsView = search.view === 'map' ? 'list' : 'map'
  return (
    <Link
      href={searchHref(locale, search, search.filters, { view: to, page: 1 })}
      scroll={false}
      aria-label={`${t.search.view.label}: ${t.search.view[to]}`}
      className="ml-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border bg-background px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true">
        {VIEW_ICONS[to]}
      </svg>
      {t.search.view[to]}
    </Link>
  )
}

type Chip = { label: string; filters: PropertyFilters }

/** Removable chips for every active filter, plus "Clear all". */
export function ActiveFilters({
  search,
  locale,
  locationNames,
}: {
  search: PropertySearch
  locale: Locale
  locationNames: Record<string, string>
}) {
  const t = getMessages(locale)
  const c = t.search.chips
  const f = search.filters
  const chips: Chip[] = []
  const without = (patch: Partial<PropertyFilters>) => ({ ...f, ...patch })
  const listChips = (
    key: 'type' | 'area' | 'location' | 'features' | 'construction',
    label: (v: string) => string,
  ) => {
    for (const v of f[key])
      chips.push({ label: label(v), filters: without({ [key]: f[key].filter((x) => x !== v) }) })
  }
  const range = (min: string, max: string, fmt: (n: number) => string) =>
    min && max ? `${fmt(+min)} – ${fmt(+max)}` : min ? fill(c.from, { v: fmt(+min) }) : fill(c.upTo, { v: fmt(+max) })
  const eur = (n: number) => formatPrice(n, locale)

  if (f.q) chips.push({ label: `“${f.q}”`, filters: without({ q: '' }) })
  if (f.deal === 'rent') chips.push({ label: c.forRent, filters: without({ deal: 'sale' }) })
  listChips('area', (v) => c.anywhere[v as keyof typeof c.anywhere] ?? v)
  listChips('location', (v) => locationNames[v] ?? v)
  listChips('type', (v) => t.options.types[v as keyof typeof t.options.types]?.[0] ?? v)
  if (f.priceMin || f.priceMax)
    chips.push({ label: fill(c.price, { range: range(f.priceMin, f.priceMax, eur) }), filters: without({ priceMin: '', priceMax: '' }) })
  if (f.ppmMin || f.ppmMax)
    chips.push({ label: fill(c.ppm, { range: range(f.ppmMin, f.ppmMax, eur) }), filters: without({ ppmMin: '', ppmMax: '' }) })
  if (f.sizeMin || f.sizeMax)
    chips.push({
      label: fill(c.area, { range: range(f.sizeMin, f.sizeMax, (n) => `${n} m²`) }),
      filters: without({ sizeMin: '', sizeMax: '' }),
    })
  if (f.beds) chips.push({ label: fill(c.beds, { n: f.beds }), filters: without({ beds: '' }) })
  if (f.seaMax) chips.push({ label: fill(c.sea, { d: formatDistance(+f.seaMax, locale) }), filters: without({ seaMax: '' }) })
  listChips('features', (v) => t.options.features[v as keyof typeof t.options.features] ?? v)
  listChips('construction', (v) => t.options.construction[v as keyof typeof t.options.construction] ?? v)
  if (f.listed)
    chips.push({
      label: f.listed === '1' ? c.listed24 : fill(c.listedDays, { n: f.listed }),
      filters: without({ listed: '' }),
    })

  if (!chips.length) return null

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.search.activeFilters}>
      {chips.map((chip) => (
        <Link
          key={chip.label}
          href={searchHref(locale, search, chip.filters)}
          scroll={false}
          aria-label={fill(t.search.removeFilter, { label: chip.label })}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary/10 pl-3 pr-2 text-sm font-medium text-primary hover:bg-primary/15"
        >
          {chip.label}
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
      ))}
      <Link
        href={searchHref(locale, search, { ...EMPTY_FILTERS, deal: f.deal })}
        scroll={false}
        className="px-2 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        {t.search.clearAll}
      </Link>
    </div>
  )
}

export function Pager({
  search,
  locale,
  totalPages,
}: {
  search: PropertySearch
  locale: Locale
  totalPages: number
}) {
  if (totalPages <= 1) return null
  const t = getMessages(locale)
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
  const cls = 'inline-flex h-10 min-w-10 items-center justify-center rounded-lg border px-3 text-sm font-medium'
  const at = (page: number) => searchHref(locale, search, search.filters, { page })
  return (
    <nav aria-label={t.search.pages} className="flex flex-wrap items-center justify-center gap-2 pt-4">
      {search.page > 1 && (
        <Link className={cn(cls, 'bg-background hover:bg-muted')} href={at(search.page - 1)}>
          {t.search.previous}
        </Link>
      )}
      {pages.map((n) => (
        <Link
          key={n}
          href={at(n)}
          aria-current={n === search.page ? 'page' : undefined}
          className={cn(
            cls,
            n === search.page ? 'border-foreground bg-foreground text-background' : 'bg-background hover:bg-muted',
          )}
        >
          {n}
        </Link>
      ))}
      {search.page < totalPages && (
        <Link className={cn(cls, 'bg-background hover:bg-muted')} href={at(search.page + 1)}>
          {t.search.next}
        </Link>
      )}
    </nav>
  )
}
