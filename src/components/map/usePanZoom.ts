'use client'

import type React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { MAP_HEIGHT, MAP_WIDTH, project, unproject } from '@/lib/map/area'

export type View = { s: number; tx: number; ty: number }
type Pt = { x: number; y: number }

/**
 * Pan & zoom for our area map. Used by the public map (AreaMap) and the admin location picker.
 * - drag to move, pinch / wheel / buttons to zoom, arrow keys and +/− when the map has focus
 * - `wheel: 'modifier'` zooms only with Ctrl/⌘ (so the page can scroll); `'always'` for the admin
 * - `onTap` fires for a click/tap that didn't move the map, with the map position tapped
 */
export function usePanZoom({
  focus,
  wheel = 'modifier',
  onWheelHint,
  onTap,
  maxZoom = 20,
}: {
  focus?: { lat: number; lng: number; zoom?: number } | null
  wheel?: 'modifier' | 'always'
  onWheelHint?: () => void
  onTap?: (p: Pt, pos: { lat: number; lng: number }) => void
  maxZoom?: number
}) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const [view, setView] = useState<View>({ s: 1, tx: 0, ty: 0 })
  const [dragging, setDragging] = useState(false)
  const pointers = useRef(new Map<number, Pt>())
  const gesture = useRef<{ dist: number; mid: Pt } | null>(null)
  const tap = useRef<{ start: Pt; moved: boolean } | null>(null)

  // Smallest zoom shows the whole area; spare room is filled with sea colour.
  const minS = size ? Math.min(size.w / MAP_WIDTH, size.h / MAP_HEIGHT) : 1
  const maxS = minS * maxZoom

  const clamp = useCallback(
    (v: View): View => {
      if (!size) return v
      const s = Math.min(maxS, Math.max(minS, v.s))
      // Centred when the map is smaller than the box, edge-to-edge when larger.
      const fit = (b: number, m: number, t: number) => (m <= b ? (b - m) / 2 : Math.min(0, Math.max(b - m, t)))
      return { s, tx: fit(size.w, MAP_WIDTH * s, v.tx), ty: fit(size.h, MAP_HEIGHT * s, v.ty) }
    },
    [size, minS, maxS],
  )

  const viewAt = useCallback(
    (lat: number | null, lng: number | null, zoom: number): View => {
      if (!size) return { s: 1, tx: 0, ty: 0 }
      const s = minS * zoom
      const c = lat != null && lng != null ? project(lat, lng) : { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 }
      return clamp({ s, tx: size.w / 2 - c.x * s, ty: size.h / 2 - c.y * s })
    },
    [size, minS, clamp],
  )

  const initialView = useCallback(
    () => (focus ? viewAt(focus.lat, focus.lng, focus.zoom ?? 4) : viewAt(null, null, 1.15)),
    [focus, viewAt],
  )

  // Measure the box and keep the map fitted when it resizes.
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize((prev) => (prev && prev.w === width && prev.h === height ? prev : { w: width, h: height }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Place the map once its size is known; afterwards only re-fit when the size changes.
  // (initialView is read through a ref: callers may pass a new `focus` object on every render.)
  const initialRef = useRef(initialView)
  initialRef.current = initialView
  const placed = useRef(false)
  useEffect(() => {
    if (!size) return
    if (!placed.current) {
      placed.current = true
      setView(initialRef.current())
    } else {
      setView((v) => {
        const c = clamp(v)
        return c.s === v.s && c.tx === v.tx && c.ty === v.ty ? v : c
      })
    }
  }, [size, clamp])

  const zoomAt = useCallback(
    (cx: number, cy: number, factor: number) =>
      setView((v) => {
        const s = Math.min(maxS, Math.max(minS, v.s * factor))
        const k = s / v.s
        return clamp({ s, tx: cx - (cx - v.tx) * k, ty: cy - (cy - v.ty) * k })
      }),
    [clamp, minS, maxS],
  )

  const zoomCenter = useCallback(
    (factor: number) => size && zoomAt(size.w / 2, size.h / 2, factor),
    [size, zoomAt],
  )
  const reset = useCallback(() => setView(initialView()), [initialView])
  const centerOn = useCallback(
    (lat: number, lng: number, zoom?: number) => setView((v) => viewAt(lat, lng, zoom ?? Math.max(v.s / minS, 4))),
    [viewAt, minS],
  )

  useEffect(() => {
    const el = box.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (wheel === 'modifier' && !(e.ctrlKey || e.metaKey)) {
        onWheelHint?.()
        return
      }
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomAt, wheel, onWheelHint])

  const toScreen = (lat: number, lng: number): Pt => {
    const { x, y } = project(lat, lng)
    return { x: view.tx + x * view.s, y: view.ty + y * view.s }
  }
  const toLatLng = (p: Pt) => unproject((p.x - view.tx) / view.s, (p.y - view.ty) / view.s)

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const r = box.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, a, input')) return // let controls be used
    box.current?.setPointerCapture(e.pointerId)
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    if (pointers.current.size === 1) tap.current = { start: p, moved: false }
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      gesture.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }
      if (tap.current) tap.current.moved = true
    }
    setDragging(true)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    if (tap.current && Math.hypot(p.x - tap.current.start.x, p.y - tap.current.start.y) > 5) tap.current.moved = true
    if (pointers.current.size === 1) {
      setView((v) => clamp({ ...v, tx: v.tx + p.x - prev.x, ty: v.ty + p.y - prev.y }))
    } else if (pointers.current.size === 2 && gesture.current) {
      const [a, b] = [...pointers.current.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      const g = gesture.current
      setView((v) => {
        const s = Math.min(maxS, Math.max(minS, v.s * (dist / (g.dist || dist))))
        const k = s / v.s
        return clamp({ s, tx: mid.x - (g.mid.x - v.tx) * k, ty: mid.y - (g.mid.y - v.ty) * k })
      })
      gesture.current = { dist, mid }
    }
  }

  const onPointerUp = (e: React.PointerEvent) => {
    const had = pointers.current.delete(e.pointerId)
    if (pointers.current.size < 2) gesture.current = null
    if (pointers.current.size === 0) {
      setDragging(false)
      if (had && e.type === 'pointerup' && tap.current && !tap.current.moved) {
        const p = local(e)
        onTap?.(p, toLatLng(p))
      }
      tap.current = null
    }
  }

  /** Arrow keys pan, +/− zoom, 0 resets. Returns true when the key was used. */
  const onKey = (e: React.KeyboardEvent): boolean => {
    if (!size || e.target !== box.current) return false
    const step = 80
    const keys: Record<string, () => void> = {
      ArrowLeft: () => setView((v) => clamp({ ...v, tx: v.tx + step })),
      ArrowRight: () => setView((v) => clamp({ ...v, tx: v.tx - step })),
      ArrowUp: () => setView((v) => clamp({ ...v, ty: v.ty + step })),
      ArrowDown: () => setView((v) => clamp({ ...v, ty: v.ty - step })),
      '+': () => zoomCenter(1.5),
      '=': () => zoomCenter(1.5),
      '-': () => zoomCenter(1 / 1.5),
      '0': reset,
    }
    const fn = keys[e.key]
    if (!fn) return false
    e.preventDefault()
    fn()
    return true
  }

  return {
    box,
    size,
    view,
    dragging,
    local,
    zoomAt,
    zoomCenter,
    reset,
    centerOn,
    onKey,
    toScreen,
    toLatLng,
    pointerHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
    },
  }
}
