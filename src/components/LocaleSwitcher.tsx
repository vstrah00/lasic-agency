'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import React, { Suspense, useEffect, useId, useRef, useState } from 'react'

import { LOCALES, LOCALE_NAMES, type Locale } from '@/i18n/config'
import { cn } from '@/utilities/ui'

function Flag({ locale, className }: { locale: Locale; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/flags/${locale}.svg`}
      alt=""
      width={20}
      height={15}
      className={cn('h-[15px] w-5 shrink-0 rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(0,0,0,0.12)]', className)}
    />
  )
}

function Menu({ locale, label, query }: { locale: Locale; label: string; query: string }) {
  const pathname = usePathname()
  const rest = pathname.replace(/^\/(hr|en|de)(?=\/|$)/, '')
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const listId = useId()

  // Close on a click outside or on Escape.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${label}: ${LOCALE_NAMES[locale]}`}
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-2 rounded-lg border bg-background px-2.5 text-sm font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <Flag locale={locale} />
        {locale.toUpperCase()}
        <svg viewBox="0 0 24 24" className={cn('size-3.5 transition-transform', open && 'rotate-180')} fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <ul
        id={listId}
        hidden={!open}
        className="absolute right-0 top-full z-50 mt-1.5 w-44 overflow-hidden rounded-lg border bg-background p-1 shadow-lg"
      >
        {LOCALES.map((l) => (
          <li key={l}>
            <Link
              href={`/${l}${rest}${query ? `?${query}` : ''}`}
              hrefLang={l}
              lang={l}
              aria-current={l === locale ? 'true' : undefined}
              onClick={() => setOpen(false)}
              className={cn(
                'flex h-10 items-center gap-3 rounded-md px-2.5 text-sm hover:bg-muted',
                l === locale && 'bg-muted font-semibold',
              )}
            >
              <Flag locale={l} />
              <span className="flex-1">{LOCALE_NAMES[l]}</span>
              {l === locale && (
                <svg viewBox="0 0 24 24" className="size-4 text-primary" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                  <path d="M5 12l5 5L20 7" />
                </svg>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function WithQuery(props: { locale: Locale; label: string }) {
  return <Menu {...props} query={useSearchParams().toString()} />
}

/** Flag + language dropdown. Keeps the current page and its filters when switching. */
export function LocaleSwitcher({ locale, label }: { locale: Locale; label: string }) {
  return (
    <Suspense fallback={<Menu locale={locale} label={label} query="" />}>
      <WithQuery locale={locale} label={label} />
    </Suspense>
  )
}
