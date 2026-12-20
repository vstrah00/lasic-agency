'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'

import { Media } from '@/components/Media'
import { fill } from '@/i18n/config'
import type { Media as MediaDoc } from '@/payload-types'
import { cn } from '@/utilities/ui'

export type GalleryText = {
  label: string
  previous: string
  next: string
  showAll: string
  open: string
  close: string
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Arrow({ dir, label, onClick, disabled, className }: { dir: 'prev' | 'next'; label: string; onClick: () => void; disabled?: boolean; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'absolute top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-zinc-900 shadow-md hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:hidden',
        dir === 'prev' ? 'left-3' : 'right-3',
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
        <path d={dir === 'prev' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
      </svg>
    </button>
  )
}

/** Horizontal scroll-snap strip that reports which slide is showing. */
function useStrip(count: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const go = useCallback(
    (i: number, instant = false) => {
      const el = ref.current
      if (!el) return
      const t = Math.max(0, Math.min(count - 1, i))
      el.scrollTo({ left: t * el.clientWidth, behavior: instant || reduced() ? 'auto' : 'smooth' })
    },
    [count],
  )
  const onScroll = (e: React.UIEvent<HTMLDivElement>) =>
    setIndex(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))
  return { ref, index, go, onScroll }
}

const stripCls =
  'flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'

/**
 * Listing photos. Phones: a swipeable strip with a counter. Larger screens: one big photo + four small.
 * Any photo opens a full-screen viewer (swipe, arrow buttons, ← → keys, Esc to close).
 */
export function ListingGallery({ photos, title, text }: { photos: MediaDoc[]; title: string; text: GalleryText }) {
  const n = photos.length
  const [viewer, setViewer] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const inline = useStrip(n)
  const big = useStrip(n)

  // Open/close the full-screen viewer and lock the page behind it.
  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (viewer !== null && !d.open) {
      d.showModal()
      document.documentElement.style.overflow = 'hidden'
      requestAnimationFrame(() => big.go(viewer, true))
    }
    if (viewer === null && d.open) d.close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewer])

  const onDialogClose = () => {
    document.documentElement.style.overflow = ''
    setViewer(null)
  }

  const openAt = (i: number) => setViewer(i)
  const alt = (m: MediaDoc) => m.alt || title
  const openLabel = (i: number) => fill(text.open, { i: i + 1, n })
  const extra = n - 5

  return (
    <>
      {/* Phones: swipe through */}
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl md:hidden">
        <div ref={inline.ref} onScroll={inline.onScroll} className={stripCls}>
          {photos.map((m, i) => (
            <button key={m.id} type="button" onClick={() => openAt(i)} aria-label={openLabel(i)} className="relative h-full w-full shrink-0 snap-center">
              <Media resource={m} fill priority={i === 0} imgClassName="object-cover" alt={alt(m)} size="100vw" />
            </button>
          ))}
        </div>
        {n > 1 && (
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 rounded-md bg-black/65 px-2 py-1 text-xs font-semibold text-white">
            {inline.index + 1} / {n}
          </span>
        )}
      </div>

      {/* Larger screens: grid, every photo opens the viewer */}
      <div className="relative hidden gap-2 overflow-hidden rounded-xl md:grid md:grid-cols-4 md:grid-rows-2">
        {photos.slice(0, 5).map((m, i) => (
          <button
            key={m.id}
            type="button"
            onClick={() => openAt(i)}
            aria-label={openLabel(i)}
            className={cn(
              'group relative overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-primary',
              i === 0 ? 'col-span-2 row-span-2 min-h-[420px]' : 'aspect-[4/3]',
              n === 1 && 'col-span-4',
            )}
          >
            <Media
              resource={m}
              fill
              priority={i === 0}
              imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              alt={alt(m)}
              size={i === 0 ? '50vw' : '25vw'}
            />
            {i === 4 && extra > 0 && (
              <span className="absolute inset-0 grid place-items-center bg-black/50 text-xl font-semibold text-white">+{extra}</span>
            )}
          </button>
        ))}
        {n > 1 && (
          <button
            type="button"
            onClick={() => openAt(0)}
            className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-2 rounded-lg border bg-white/95 px-3 text-sm font-semibold text-zinc-900 shadow hover:bg-white"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />
            </svg>
            {fill(text.showAll, { n })}
          </button>
        )}
      </div>

      {/* Full-screen viewer */}
      <dialog
        ref={dialog}
        aria-label={`${text.label}: ${title}`}
        onClose={onDialogClose}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault()
            big.go(big.index + 1)
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault()
            big.go(big.index - 1)
          }
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-zinc-950 p-0 text-white backdrop:bg-black"
      >
        {viewer !== null && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <p className="min-w-0 truncate text-sm">
                <span className="font-semibold">{big.index + 1} / {n}</span>
                <span className="ml-3 text-white/70">{title}</span>
              </p>
              <button
                type="button"
                autoFocus
                onClick={() => dialog.current?.close()}
                aria-label={text.close}
                className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
              >
                <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>
            <div className="relative min-h-0 flex-1">
              <div ref={big.ref} onScroll={big.onScroll} className={stripCls}>
                {photos.map((m) => (
                  <figure key={m.id} className="relative m-0 h-full w-full shrink-0 snap-center">
                    <Media resource={m} fill imgClassName="object-contain" alt={alt(m)} size="100vw" />
                  </figure>
                ))}
              </div>
              {n > 1 && (
                <>
                  <Arrow dir="prev" label={text.previous} onClick={() => big.go(big.index - 1)} disabled={big.index === 0} className="[@media(hover:none)]:hidden" />
                  <Arrow dir="next" label={text.next} onClick={() => big.go(big.index + 1)} disabled={big.index >= n - 1} className="[@media(hover:none)]:hidden" />
                </>
              )}
            </div>
            <p className="min-h-10 px-4 py-3 text-center text-xs text-white/70">
              {photos[big.index]?.alt}
              {photos[big.index]?.credit ? ` — ${photos[big.index]?.credit}` : ''}
            </p>
          </div>
        )}
      </dialog>
    </>
  )
}
