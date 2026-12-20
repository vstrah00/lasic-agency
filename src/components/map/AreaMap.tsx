'use client'

import Image from 'next/image'
import Link from 'next/link'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { MAP_HEIGHT, MAP_IMAGE, MAP_WIDTH, project } from '@/lib/map/area'
import type { DirectionsLinks as Links } from '@/lib/map/links'

import { DirectionsLinks } from './DirectionsLinks'
import { usePanZoom } from './usePanZoom'
import { cn } from '@/utilities/ui'

export type MapPin = {
  id: number | string
  lat: number
  lng: number
  /** Short text on the pin, e.g. "€365k". */
  label: string
  title: string
  subtitle?: string
  price?: string
  ppm?: string
  href?: string
  /** Google / Apple Maps links shown in the pin's card. */
  directions?: Links
  /** Small photo in the pin's card (a square copy of the first gallery picture). */
  photo?: { src: string; alt: string }
}
export type MapPlace = { name: string; lat: number; lng: number }
export type MapText = {
  label: string
  zoomIn: string
  zoomOut: string
  reset: string
  wheelHint: string
  viewListing: string
  close: string
  directions: string
  google: string
  apple: string
  opensInNewTab: string
}

const PIN_H = 28

/**
 * Our own map of Trogir & Okrug (built from OpenStreetMap data by `npm run build:map`).
 * Drag to move, pinch / Ctrl+scroll / double-click / buttons to zoom, arrow keys when focused.
 * Set `--map-inset` on a parent when something covers the map's bottom edge: the credit and pin card move up.
 * Pins keep their size while the map zooms; overlapping pins shrink to dots; place names that would
 * collide with a pin or another name are left out. Without `focus` the map opens framed on the pins.
 */
export function AreaMap({
  pins,
  places = [],
  text,
  focus,
  selectable = true,
  className,
}: {
  pins: MapPin[]
  places?: MapPlace[]
  text: MapText
  /** Start zoomed in on this point (listing page). */
  focus?: { lat: number; lng: number; zoom?: number }
  /** Pins open a card when clicked. Off for the single pin on a listing page. */
  selectable?: boolean
  className?: string
}) {
  const [active, setActive] = useState<MapPin['id'] | null>(null)
  const [hint, setHint] = useState(false)
  const hintTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const showHint = useCallback(() => {
    setHint(true)
    clearTimeout(hintTimer.current)
    hintTimer.current = setTimeout(() => setHint(false), 1400)
  }, [])
  const fit = useMemo(() => pins.map((p) => project(p.lat, p.lng)), [pins])
  const { box, size, view, dragging, local, zoomAt, zoomCenter, reset, panBy, onKey, pointerHandlers } = usePanZoom({
    focus,
    fit,
    wheel: 'modifier',
    onWheelHint: showHint,
  })

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setActive(null)
    else onKey(e)
  }

  // Screen positions; pins that would overlap an earlier one become dots.
  const laidOut = useMemo(() => {
    if (!size) return []
    const items = pins
      .map((p) => {
        const { x, y } = project(p.lat, p.lng)
        return { pin: p, sx: view.tx + x * view.s, sy: view.ty + y * view.s, w: p.label.length * 7.5 + 20 }
      })
      .filter((i) => i.sx > -40 && i.sx < size.w + 40 && i.sy > -10 && i.sy < size.h + PIN_H + 10)
      .sort((a, b) => (a.pin.id === active ? 1 : 0) - (b.pin.id === active ? 1 : 0) || a.sy - b.sy)
    const boxes: { l: number; r: number; t: number; b: number }[] = []
    return items.map((i) => {
      const rect = { l: i.sx - i.w / 2, r: i.sx + i.w / 2, t: i.sy - PIN_H, b: i.sy }
      const isActive = i.pin.id === active
      const overlaps = boxes.some((o) => rect.l < o.r && rect.r > o.l && rect.t < o.b && rect.b > o.t)
      const dot = overlaps && !isActive
      if (!dot) boxes.push(rect)
      return { ...i, dot, isActive }
    })
  }, [pins, view, size, active])

  // Place names under the pins: skip any that would overlap a pin, a dot or an earlier name.
  const labels = useMemo(() => {
    if (!size) return []
    const taken = laidOut.map(({ sx, sy, w, dot }) =>
      dot ? { l: sx - 9, r: sx + 9, t: sy - 9, b: sy + 9 } : { l: sx - w / 2, r: sx + w / 2, t: sy - PIN_H, b: sy },
    )
    return places.flatMap((pl) => {
      const { x, y } = project(pl.lat, pl.lng)
      const left = view.tx + x * view.s
      const top = view.ty + y * view.s + 8
      const w = pl.name.length * 7.6 + 6
      const r = { l: left - w / 2, r: left + w / 2, t: top, b: top + 15 }
      if (r.r < 0 || r.l > size.w || r.b < 0 || r.t > size.h) return []
      if (taken.some((o) => r.l < o.r && r.r > o.l && r.t < o.b && r.b > o.t)) return []
      taken.push(r)
      return [{ name: pl.name, left, top }]
    })
  }, [places, laidOut, view, size])

  // The card stays on screen for a moment after closing, so it can animate out.
  const [shown, setShown] = useState<MapPin['id'] | null>(null)
  const [closing, setClosing] = useState(false)
  useEffect(() => {
    if (active != null) {
      setShown(active)
      setClosing(false)
      return
    }
    if (shown == null) return
    setClosing(true)
    const t = setTimeout(() => {
      setShown(null)
      setClosing(false)
    }, 150)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])
  const cardPin = pins.find((p) => p.id === shown)

  // When a card opens, slide the map so the chosen pin isn't hidden behind it (or cut off at an edge).
  const card = useRef<HTMLDivElement>(null)
  const laidOutRef = useRef(laidOut)
  laidOutRef.current = laidOut
  useEffect(() => {
    if (shown == null || shown !== active || !size) return
    const frame = requestAnimationFrame(() => {
      const c = card.current
      const item = laidOutRef.current.find((i) => i.pin.id === shown)
      if (!c || !item) return
      const pin = { l: item.sx - item.w / 2, r: item.sx + item.w / 2, t: item.sy - PIN_H, b: item.sy }
      const room = { l: c.offsetLeft - 8, r: c.offsetLeft + c.offsetWidth + 8, t: c.offsetTop - 12 }
      let dx = 0
      let dy = 0
      if (pin.r > room.l && pin.l < room.r && pin.b > room.t) dy = room.t - pin.b
      else if (pin.t < 8) dy = 8 - pin.t
      if (pin.l < 8) dx = 8 - pin.l
      else if (pin.r > size.w - 8) dx = size.w - 8 - pin.r
      if (dx || dy) panBy(dx, dy)
    })
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown])

  const btn =
    'grid size-10 place-items-center bg-white text-zinc-900 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary'

  return (
    <div
      ref={box}
      role="region"
      aria-label={text.label}
      tabIndex={0}
      onKeyDown={onKeyDown}
      {...pointerHandlers}
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest('button, a')) return
        const p = local(e)
        zoomAt(p.x, p.y, 2)
      }}
      className={cn(
        'relative isolate touch-none select-none overflow-clip rounded-xl border bg-[#bfdcea] outline-none focus-visible:ring-2 focus-visible:ring-primary',
        dragging ? 'cursor-grabbing' : 'cursor-grab',
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={MAP_IMAGE}
        alt=""
        width={MAP_WIDTH}
        height={MAP_HEIGHT}
        draggable={false}
        className={cn('pointer-events-none absolute left-0 top-0 transition-opacity', size ? 'opacity-100' : 'opacity-0')}
        style={{
          width: MAP_WIDTH,
          height: MAP_HEIGHT,
          maxWidth: 'none',
          transformOrigin: '0 0',
          transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.s})`,
        }}
      />

      {labels.map((l) => (
        <span
          key={l.name}
          aria-hidden="true"
          className="pointer-events-none absolute -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-zinc-600 [text-shadow:0_0_3px_#fff,0_0_3px_#fff,0_0_3px_#fff]"
          style={{ left: l.left, top: l.top }}
        >
          {l.name}
        </span>
      ))}

      {laidOut.map(({ pin, sx, sy, dot, isActive }) => {
        const common = { left: sx, top: sy, zIndex: isActive ? 30 : dot ? 10 : 20 }
        if (!selectable) {
          return (
            <span
              key={pin.id}
              role="img"
              aria-label={pin.title}
              className="absolute -translate-x-1/2 -translate-y-full"
              style={common}
            >
              <svg viewBox="0 0 24 32" className="h-9 w-7 drop-shadow" aria-hidden="true">
                <path d="M12 31s10-10.6 10-18.5A10 10 0 0 0 2 12.5C2 20.4 12 31 12 31z" className="fill-primary stroke-white" strokeWidth="2" />
                <circle cx="12" cy="12.5" r="3.6" fill="#fff" />
              </svg>
            </span>
          )
        }
        return dot ? (
          <button
            key={pin.id}
            type="button"
            aria-label={`${pin.title}, ${pin.price ?? pin.label}`}
            onClick={() => setActive(pin.id)}
            className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-zinc-900 shadow focus-visible:outline-2 focus-visible:outline-primary"
            style={common}
          />
        ) : (
          <button
            key={pin.id}
            type="button"
            aria-label={`${pin.title}, ${pin.price ?? pin.label}`}
            aria-pressed={isActive}
            onClick={() => setActive(isActive ? null : pin.id)}
            className={cn(
              'absolute flex h-7 origin-bottom -translate-x-1/2 -translate-y-full items-center whitespace-nowrap rounded-full border-2 px-2.5 text-[13px] font-bold shadow-md transition-[background-color,border-color,color,scale] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none',
              isActive
                ? 'scale-110 border-primary bg-primary text-primary-foreground'
                : 'border-white bg-white text-zinc-900 hover:bg-zinc-100',
            )}
            style={common}
          >
            {pin.label}
          </button>
        )
      })}

      <div className="absolute right-3 top-3 z-40 flex flex-col overflow-hidden rounded-lg border bg-white shadow">
        <button type="button" aria-label={text.zoomIn} className={btn} onClick={() => zoomCenter(1.6)}>
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
        <button type="button" aria-label={text.zoomOut} className={cn(btn, 'border-t')} onClick={() => zoomCenter(1 / 1.6)}>
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M5 12h14" /></svg>
        </button>
        <button type="button" aria-label={text.reset} className={cn(btn, 'border-t')} onClick={reset}>
          <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
        </button>
      </div>

      {cardPin && selectable && (
        <div
          key={cardPin.id}
          ref={card}
          role="group"
          aria-label={cardPin.title}
          className={cn(
            'absolute bottom-[calc(var(--map-inset,0px)+0.75rem)] left-3 right-3 z-40 origin-bottom rounded-2xl border bg-background p-2.5 text-foreground shadow-xl sm:right-auto sm:w-[340px]',
            // Rises in from just below; sinks back out when closed.
            'transition duration-200 ease-out starting:translate-y-4 starting:scale-95 starting:opacity-0 motion-reduce:transition-none',
            closing && 'pointer-events-none translate-y-3 scale-95 opacity-0 duration-150 ease-in',
          )}
        >
          <CardRow
            href={cardPin.href}
            label={`${text.viewListing}: ${cardPin.title}`}
            className="relative flex items-center gap-3 rounded-xl pr-9 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary"
          >
            {cardPin.photo && (
              <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                <Image src={cardPin.photo.src} alt="" fill sizes="64px" quality={100} className="object-cover" />
              </span>
            )}
            <span className="min-w-0 flex-1 py-0.5">
              {cardPin.subtitle && <span className="block truncate text-xs text-muted-foreground">{cardPin.subtitle}</span>}
              <span className="mt-0.5 line-clamp-2 text-[15px] font-semibold leading-snug">{cardPin.title}</span>
              {cardPin.price && (
                <span className="mt-1 flex items-baseline gap-2">
                  <span className="font-bold">{cardPin.price}</span>
                  {cardPin.ppm && <span className="text-xs text-muted-foreground">{cardPin.ppm}</span>}
                </span>
              )}
            </span>
            {cardPin.href && (
              <svg viewBox="0 0 24 24" className="absolute bottom-1.5 right-1.5 size-5 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 6l6 6-6 6" />
              </svg>
            )}
          </CardRow>
          <button
            type="button"
            aria-label={text.close}
            onClick={() => setActive(null)}
            className="absolute right-2 top-2 grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          {cardPin.directions && (
            <DirectionsLinks links={cardPin.directions} text={text} compact hideLabel className="mt-2.5 border-t pt-2.5" />
          )}
        </div>
      )}

      <div
        aria-hidden={!hint}
        className={cn(
          'pointer-events-none absolute inset-0 z-50 grid place-items-center bg-black/40 p-6 text-center text-sm font-medium text-white transition-opacity',
          hint ? 'opacity-100' : 'opacity-0',
        )}
      >
        {text.wheelHint}
      </div>

      <a
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noopener noreferrer"
        className="absolute bottom-[var(--map-inset,0px)] right-0 z-40 rounded-tl-md bg-white/85 px-1.5 py-0.5 text-[10px] text-zinc-700 hover:underline"
      >
        © OpenStreetMap contributors
      </a>
    </div>
  )
}

/** The card's main row: a link to the listing when there is one. */
function CardRow({
  href,
  label,
  className,
  children,
}: {
  href?: string
  label: string
  className?: string
  children: React.ReactNode
}) {
  return href ? (
    <Link href={href} aria-label={label} className={className}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  )
}
