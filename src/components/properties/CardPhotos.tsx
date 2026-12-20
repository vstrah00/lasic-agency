'use client'

import Link from 'next/link'
import React, { useRef, useState } from 'react'

import { Media } from '@/components/Media'
import type { Media as MediaDoc } from '@/payload-types'
import { cn } from '@/utilities/ui'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Photo strip on a property card: swipe on phones, arrow buttons on hover with a mouse,
 * dots show where you are. Tapping a photo opens the listing.
 */
export function CardPhotos({
  photos,
  href,
  text,
  priority,
  children,
}: {
  photos: MediaDoc[]
  href: string
  text: { previous: string; next: string }
  priority?: boolean
  /** Badges shown on top of the photos. */
  children?: React.ReactNode
}) {
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const n = photos.length

  const go = (i: number) => {
    const el = track.current
    if (!el) return
    const target = Math.max(0, Math.min(n - 1, i))
    el.scrollTo({ left: target * el.clientWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  const arrow =
    'absolute top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-zinc-900 shadow-md transition-opacity hover:bg-white focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary disabled:hidden [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/photos:opacity-100 [@media(hover:none)]:hidden'

  return (
    // z-10 lifts the photos above the card's whole-card link, so they can be swiped.
    <div className="group/photos relative z-10 aspect-[4/3] overflow-hidden bg-muted">
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget
          setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
        }}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((m, i) => (
          <Link
            key={m.id}
            href={href}
            tabIndex={-1}
            aria-hidden="true"
            draggable={false}
            className="relative h-full w-full shrink-0 snap-center"
          >
            <Media
              resource={m}
              fill
              imgClassName="object-cover"
              size="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 400px"
              priority={priority && i === 0}
              loading={priority && i === 0 ? undefined : 'lazy'}
            />
          </Link>
        ))}
      </div>

      {children}

      {n > 1 && (
        <>
          <button type="button" aria-label={text.previous} onClick={() => go(index - 1)} disabled={index === 0} className={cn(arrow, 'left-2')}>
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </button>
          <button type="button" aria-label={text.next} onClick={() => go(index + 1)} disabled={index >= n - 1} className={cn(arrow, 'right-2')}>
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
          <div aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1.5">
            {photos.map((m, i) => (
              <span
                key={m.id}
                className={cn('size-1.5 rounded-full shadow-[0_0_2px_rgba(0,0,0,0.5)] transition-colors', i === index ? 'bg-white' : 'bg-white/55')}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
