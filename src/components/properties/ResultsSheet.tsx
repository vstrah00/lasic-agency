'use client'

import React, { useEffect, useRef, useState } from 'react'

import { cn } from '@/utilities/ui'

/** Height of the phone toolbar (`h-14`) the map and sheet stop under. */
const TOOLBAR = 56
/** How far the sheet's rounded top reaches over the map (`-mt-5`); the map lifts its credit by this much. */
const OVERLAP = 20

/**
 * Phones and tablets, map view: the results are a sheet that slides up over the map as you scroll
 * (the map stays put under the toolbar) and back down to show the map again. Normal page scrolling
 * moves it, so it feels like the phone's own scrolling; the handle jumps between the two positions.
 * Desktop, and the list view: a plain wrapper.
 */
export function ResultsSheet({
  active,
  count,
  text,
  children,
}: {
  /** Map view. */
  active: boolean
  /** e.g. "12 nekretnina", shown on the handle. */
  count: string
  text: { showList: string; showMap: string }
  children: React.ReactNode
}) {
  const sheet = useRef<HTMLDivElement>(null)
  const [up, setUp] = useState(false)

  useEffect(() => {
    if (!active) return
    const onScroll = () => {
      const el = sheet.current
      if (el) setUp(el.getBoundingClientRect().top <= TOOLBAR + 4)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [active])

  const toggle = () => {
    const el = sheet.current
    const map = document.getElementById('results-map')
    if (!el || !map) return
    const top = el.getBoundingClientRect().top
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollBy({
      // Up: sheet to just under the toolbar. Down: sheet back below the whole map.
      top: up ? top - (TOOLBAR + map.offsetHeight - OVERLAP) : top - TOOLBAR,
      behavior: smooth ? 'smooth' : 'auto',
    })
  }

  return (
    <div
      ref={sheet}
      className={cn(
        'space-y-4',
        active &&
          'relative z-10 -mx-4 -mt-5 rounded-t-[20px] bg-background px-4 pb-6 shadow-[0_-8px_24px_-10px_rgb(0_0_0/0.3)] md:-mx-8 md:px-8 lg:static lg:mx-0 lg:mt-0 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none',
      )}
    >
      {active && (
        <button
          type="button"
          onClick={toggle}
          aria-label={`${count}. ${up ? text.showMap : text.showList}`}
          className="-mx-4 flex w-[calc(100%+2rem)] flex-col items-center gap-1.5 rounded-t-[20px] px-4 pb-1 pt-2.5 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary md:-mx-8 md:w-[calc(100%+4rem)] lg:hidden"
        >
          <span aria-hidden="true" className="h-1.5 w-10 rounded-full bg-foreground/20" />
          <span className="flex items-center gap-1.5 text-sm font-semibold">
            {count}
            <svg
              viewBox="0 0 24 24"
              className={cn('size-4 text-muted-foreground transition-transform', up && 'rotate-180')}
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 15l6-6 6 6" />
            </svg>
          </span>
        </button>
      )}
      {children}
    </div>
  )
}
