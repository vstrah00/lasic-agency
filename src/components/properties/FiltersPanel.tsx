'use client'

import { useRouter } from 'next/navigation'
import React, { useCallback, useEffect, useRef, useState, useTransition } from 'react'

import { type Locale, fill, localePath, plural } from '@/i18n/config'
import type { Messages } from '@/i18n/messages'
import { formatDistance } from '@/lib/properties/format'
import { CONSTRUCTION, FEATURES, PROPERTY_TYPES, SEA_DISTANCES } from '@/lib/properties/options'
import {
  EMPTY_FILTERS,
  type PropertyFilters,
  type PropertySearch,
  countActive,
  toQueryString,
} from '@/lib/properties/search'
import { cn } from '@/utilities/ui'

import { useFiltersUI } from './FiltersUI'

export type LocationGroup = {
  area: string
  label: string
  items: { slug: string; name: string }[]
}

/** The translated text the panel needs (only plain strings can be passed to a client component). */
export type FiltersText = {
  f: Messages['filters']
  types: Record<string, string>
  features: Record<string, string>
  construction: Record<string, string>
  anywhere: Record<string, string>
}

type ListKey = 'type' | 'area' | 'location' | 'features' | 'construction'

const TYPING_DELAY = 600
const CLICK_DELAY = 120

/**
 * Desktop: sidebar next to the results. Phones and tablets: a full-screen panel opened by the
 * toolbar's Filters button (FiltersUI), with a "Show N properties" button at the bottom.
 * Results update while you choose, either way.
 */
export function FiltersPanel({
  search,
  groups,
  locale,
  text,
  total,
}: {
  search: PropertySearch
  groups: LocationGroup[]
  locale: Locale
  text: FiltersText
  /** Number of results for the current filters (updates as the page reloads its results). */
  total: number
}) {
  const { f } = text
  const router = useRouter()
  const [values, setValues] = useState<PropertyFilters>(search.filters)
  const { open, setOpen, buttonRef } = useFiltersUI()
  const sheet = useRef<HTMLDivElement>(null)
  const [isPending, startTransition] = useTransition()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const lastSent = useRef<string | null>(null)
  const keep = { sort: search.sort, view: search.view }
  const serverQs = toQueryString(search.filters, keep)

  // The URL changed somewhere else (chips, sort, back button): show its filters.
  // Skip it when it is the URL we just asked for, so typing ahead is never overwritten.
  useEffect(() => {
    if (serverQs !== lastSent.current) setValues(search.filters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverQs])

  const navigate = (next: PropertyFilters) => {
    const qs = toQueryString(next, keep)
    lastSent.current = qs
    startTransition(() => router.replace(localePath(locale, `/properties${qs}`), { scroll: false }))
  }

  const update = (patch: Partial<PropertyFilters>, delay = CLICK_DELAY) => {
    const next = { ...values, ...patch }
    setValues(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => navigate(next), delay)
  }

  const toggle = (key: ListKey, value: string, extra?: Partial<PropertyFilters>) => {
    const list = values[key]
    update({ [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value], ...extra })
  }

  const active = countActive(values)

  const close = useCallback(() => {
    setOpen(false)
    buttonRef.current?.focus()
  }, [setOpen, buttonRef])

  // Full-screen panel (phones/tablets): lock the page behind it and focus its close button.
  // Closes itself if the window grows to desktop width, where the panel is a sidebar.
  useEffect(() => {
    if (!open) return
    const desktop = window.matchMedia('(min-width: 1024px)')
    if (desktop.matches) {
      setOpen(false)
      return
    }
    const html = document.documentElement
    const before = html.style.overflow
    html.style.overflow = 'hidden'
    sheet.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    const onWiden = () => desktop.matches && setOpen(false)
    desktop.addEventListener('change', onWiden)
    return () => {
      html.style.overflow = before
      desktop.removeEventListener('change', onWiden)
    }
  }, [open, setOpen])

  // Esc closes; Tab stays inside the open panel.
  const onSheetKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    } else if (e.key === 'Tab' && sheet.current) {
      const els = Array.from(
        sheet.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select'),
      ).filter((el) => el.offsetParent !== null)
      const first = els[0]
      const last = els[els.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last?.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first?.focus()
      }
    }
  }

  const numberField = (key: keyof PropertyFilters, label: string, placeholder: string, fullLabel: string) => (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</span>
      <input
        name={key}
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        placeholder={placeholder}
        aria-label={fullLabel}
        value={values[key] as string}
        onChange={(e) => update({ [key]: e.target.value.replace(/[^\d]/g, '') }, TYPING_DELAY)}
        className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
      />
    </label>
  )

  const rangeFields = (min: keyof PropertyFilters, max: keyof PropertyFilters, what: string) => (
    <div className="grid grid-cols-2 gap-2">
      {numberField(min, f.min, f.noMin, fill(f.minAria, { what }))}
      {numberField(max, f.max, f.noMax, fill(f.maxAria, { what }))}
    </div>
  )

  const checkbox = (
    key: ListKey,
    value: string,
    label: string,
    opts?: { disabled?: boolean; checked?: boolean; onChange?: () => void },
  ) => (
    <label key={value} className={cn('flex min-h-8 items-center gap-2.5 text-sm', opts?.disabled && 'text-muted-foreground')}>
      <input
        type="checkbox"
        name={key}
        value={value}
        checked={opts?.checked ?? values[key].includes(value)}
        disabled={opts?.disabled}
        onChange={opts?.onChange ?? (() => toggle(key, value))}
        className="size-4 accent-primary"
      />
      {label}
    </label>
  )

  const pills = (key: 'beds' | 'seaMax', options: { value: string; label: string }[], legend: string) => (
    <Section legend={legend}>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <label key={o.value} className="relative">
            <input
              type="radio"
              name={key}
              value={o.value}
              checked={values[key] === o.value}
              onChange={() => update({ [key]: o.value })}
              className="peer absolute inset-0 opacity-0"
            />
            <span className="inline-flex h-9 min-w-11 cursor-pointer items-center justify-center rounded-lg border bg-background px-3 text-[13px] font-medium peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </Section>
  )

  return (
    <aside aria-label={f.title} className={cn('w-full shrink-0 lg:block lg:w-72', open ? 'block' : 'hidden')}>
      <div
        ref={sheet}
        id="property-filters"
        role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined}
        aria-labelledby="property-filters-title"
        onKeyDown={onSheetKeyDown}
        className="fixed inset-0 z-50 flex flex-col bg-background lg:static lg:z-auto lg:rounded-xl lg:border"
      >
        <form
          method="get"
          action={localePath(locale, '/properties')}
          onSubmit={(e) => {
            e.preventDefault()
            clearTimeout(timer.current)
            navigate(values)
            if (open) close()
          }}
          className="flex min-h-0 flex-1 flex-col lg:gap-5 lg:p-5"
        >
          {search.sort !== 'newest' && <input type="hidden" name="sort" value={search.sort} />}
          {search.view === 'map' && <input type="hidden" name="view" value="map" />}

          <div className="flex items-center justify-between gap-3 border-b py-2 pl-4 pr-2 lg:border-0 lg:p-0">
            <h2 id="property-filters-title" className="text-base font-semibold">
              {f.title}
            </h2>
            <div className="flex items-center gap-2">
              <span aria-live="polite" className="text-xs text-muted-foreground">
                {isPending ? f.updating : ''}
              </span>
              {active > 0 && (
                <button
                  type="button"
                  onClick={() => update(EMPTY_FILTERS, 0)}
                  className="rounded px-1 text-[13px] font-medium text-muted-foreground hover:text-foreground"
                >
                  {f.reset}
                </button>
              )}
              <button
                type="button"
                data-autofocus
                onClick={close}
                aria-label={f.close}
                className="grid size-10 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
              >
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-4 lg:overflow-visible lg:p-0">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">{f.search}</span>
              <input
                name="q"
                type="search"
                placeholder={f.searchPlaceholder}
                value={values.q}
                onChange={(e) => update({ q: e.target.value }, TYPING_DELAY)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>

            <Section legend={f.location}>
              {groups.map((g) => {
                const allChecked = values.area.includes(g.area)
                return (
                  <div key={g.area} className="mb-2 last:mb-0">
                    {checkbox('area', g.area, text.anywhere[g.area] ?? g.label, {
                      onChange: () =>
                        // Choosing the whole area replaces its individual settlements.
                        toggle('area', g.area, {
                          location: values.location.filter((s) => !g.items.some((i) => i.slug === s)),
                        }),
                    })}
                    <div className="ml-6 border-l pl-3">
                      {g.items.map((i) =>
                        checkbox('location', i.slug, i.name, {
                          disabled: allChecked,
                          checked: allChecked || values.location.includes(i.slug),
                        }),
                      )}
                    </div>
                  </div>
                )
              })}
            </Section>

            <Section legend={f.type}>
              {PROPERTY_TYPES.map((p) => checkbox('type', p.value, text.types[p.value] ?? p.label))}
            </Section>

            <Section legend={f.price}>{rangeFields('priceMin', 'priceMax', f.whatPrice)}</Section>
            <Section legend={f.ppm}>{rangeFields('ppmMin', 'ppmMax', f.whatPpm)}</Section>
            <Section legend={f.area}>{rangeFields('sizeMin', 'sizeMax', f.whatArea)}</Section>

            {pills(
              'beds',
              [{ value: '', label: f.any }, ...[1, 2, 3, 4].map((n) => ({ value: String(n), label: `${n}+` }))],
              f.bedrooms,
            )}
            {pills(
              'seaMax',
              [{ value: '', label: f.any }, ...SEA_DISTANCES.map((m) => ({ value: String(m), label: formatDistance(m, locale) }))],
              f.sea,
            )}

            <Section legend={f.features}>
              {FEATURES.map((x) => checkbox('features', x.value, text.features[x.value] ?? x.label))}
            </Section>
            <Section legend={f.building}>
              {CONSTRUCTION.map((x) => checkbox('construction', x.value, text.construction[x.value] ?? x.label))}
            </Section>

            <Section legend={f.listed}>
              <select
                name="listed"
                value={values.listed}
                onChange={(e) => update({ listed: e.target.value })}
                aria-label={f.listed}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="">{f.listedOptions.any}</option>
                <option value="1">{f.listedOptions.d1}</option>
                <option value="7">{f.listedOptions.d7}</option>
                <option value="30">{f.listedOptions.d30}</option>
              </select>
            </Section>
          </div>

          <div className="border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:border-0 lg:p-0">
            <button
              type="submit"
              className="h-11 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              {isPending ? f.updating : plural(locale, total, f.showCount)}
            </button>
          </div>
        </form>
      </div>
    </aside>
  )
}

function Section({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t pt-4 first-of-type:border-t-0 first-of-type:pt-0">
      <legend className="float-left mb-2.5 w-full text-sm font-semibold">{legend}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  )
}
