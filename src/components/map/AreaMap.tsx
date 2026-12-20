'use client'

import Link from 'next/link'
import React, { useCallback, useMemo, useRef, useState } from 'react'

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
 * Pins keep their size while the map zooms; overlapping pins shrink to dots.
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
  const { box, size, view, dragging, local, zoomAt, zoomCenter, reset, onKey, pointerHandlers } = usePanZoom({
    focus,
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

  const activePin = pins.find((p) => p.id === active)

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
        'relative touch-none select-none overflow-clip rounded-xl border bg-[#bfdcea] outline-none focus-visible:ring-2 focus-visible:ring-primary',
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

      {size &&
        places.map((pl) => {
          const { x, y } = project(pl.lat, pl.lng)
          return (
            <span
              key={pl.name}
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-zinc-600 [text-shadow:0_0_3px_#fff,0_0_3px_#fff,0_0_3px_#fff]"
              style={{ left: view.tx + x * view.s, top: view.ty + y * view.s + 8 }}
            >
              {pl.name}
            </span>
          )
        })}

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
              'absolute flex h-7 -translate-x-1/2 -translate-y-full items-center whitespace-nowrap rounded-full border-2 px-2.5 text-[13px] font-bold shadow-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              isActive ? 'border-primary bg-primary text-primary-foreground' : 'border-white bg-white text-zinc-900 hover:bg-zinc-100',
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

      {activePin && selectable && (
        <div className="absolute bottom-3 left-3 right-3 z-40 rounded-xl border bg-background p-4 text-foreground shadow-lg sm:right-auto sm:w-80">
          <button
            type="button"
            aria-label={text.close}
            onClick={() => setActive(null)}
            className="absolute right-2 top-2 grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          {activePin.subtitle && <p className="pr-8 text-xs text-muted-foreground">{activePin.subtitle}</p>}
          <p className="mt-0.5 pr-8 font-semibold leading-snug">{activePin.title}</p>
          {activePin.price && (
            <p className="mt-1.5 text-sm">
              <span className="text-base font-bold">{activePin.price}</span>
              {activePin.ppm && <span className="ml-2 text-muted-foreground">{activePin.ppm}</span>}
            </p>
          )}
          {activePin.href && (
            <Link
              href={activePin.href}
              className="mt-3 flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              {text.viewListing}
            </Link>
          )}
          {activePin.directions && (
            <DirectionsLinks links={activePin.directions} text={text} compact className="mt-3 border-t pt-3" />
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
        className="absolute bottom-0 right-0 z-40 rounded-tl-md bg-white/85 px-1.5 py-0.5 text-[10px] text-zinc-700 hover:underline"
      >
        © OpenStreetMap contributors
      </a>
    </div>
  )
}
