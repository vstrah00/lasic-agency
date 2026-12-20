'use client'

import type React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { CORE_BOX, MAP_HEIGHT, MAP_WIDTH, project, unproject } from '@/lib/map/area'

export type View = { s: number; tx: number; ty: number }
type Pt = { x: number; y: number }

/**
 * Pan & zoom for our area map. Used by the public map (AreaMap) and the admin location picker.
 * - drag to move, pinch / wheel / buttons to zoom, arrow keys and +/− when the map has focus
 * - `wheel: 'modifier'` zooms only with Ctrl/⌘ (so the page can scroll); `'always'` for the admin
 * - `onTap` fires for a click/tap that didn't move the map, with the map position tapped
 * - `fit`: start (and reset) framed on these map points, e.g. the search results; re-frames when they change
 */
export function usePanZoom({
  focus,
  fit,
  wheel = 'modifier',
  onWheelHint,
  onTap,
  maxZoom = 20,
}: {
  focus?: { lat: number; lng: number; zoom?: number } | null
  /** Map positions (from `project`) to frame. Ignored when `focus` is given. */
  fit?: Pt[]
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

  // Zoom 1 (for `focus`, and the zoom-out limit) = the agency's core area just fits. The map file reaches
  // further north and south, so tall boxes (phones) are filled with real map: never zoom out so far that
  // the map stops covering the box's height (that left a strip of sea colour on big phones).
  const coreS = size ? Math.min(size.w / CORE_BOX.w, size.h / CORE_BOX.h) : 1
  const minS = size ? Math.max(coreS, size.h / MAP_HEIGHT) : 1
  const maxS = coreS * maxZoom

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
      const s = coreS * zoom
      const c =
        lat != null && lng != null ? project(lat, lng) : { x: CORE_BOX.x + CORE_BOX.w / 2, y: CORE_BOX.y + CORE_BOX.h / 2 }
      return clamp({ s, tx: size.w / 2 - c.x * s, ty: size.h / 2 - c.y * s })
    },
    [size, coreS, clamp],
  )

  /** Frames the points, leaving room for price labels above them; never closer than 5× the whole-area zoom. */
  const fitView = useCallback(
    (pts: Pt[]): View => {
      if (!size) return { s: 1, tx: 0, ty: 0 }
      const xs = pts.map((p) => p.x)
      const ys = pts.map((p) => p.y)
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      const padX = 56
      const padTop = 48
      const padBottom = 24
      const s = Math.min(
        coreS * 5,
        Math.max(
          minS,
          Math.min((size.w - 2 * padX) / Math.max(x1 - x0, 1), (size.h - padTop - padBottom) / Math.max(y1 - y0, 1)),
        ),
      )
      return clamp({
        s,
        tx: size.w / 2 - ((x0 + x1) / 2) * s,
        ty: (size.h + padTop - padBottom) / 2 - ((y0 + y1) / 2) * s,
      })
    },
    [size, minS, coreS, clamp],
  )

  const initialView = useCallback(
    () =>
      focus
        ? viewAt(focus.lat, focus.lng, focus.zoom ?? 4)
        : fit?.length
          ? fitView(fit)
          : viewAt(null, null, 1.15),
    [focus, fit, viewAt, fitView],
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

  // New results (filters changed): frame them again.
  const fitKey = fit?.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(' ') ?? ''
  const lastFit = useRef(fitKey)
  useEffect(() => {
    if (fitKey === lastFit.current) return
    lastFit.current = fitKey
    if (placed.current) setView(initialRef.current())
  }, [fitKey])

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
    (lat: number, lng: number, zoom?: number) => setView((v) => viewAt(lat, lng, zoom ?? Math.max(v.s / coreS, 4))),
    [viewAt, coreS],
  )

  // Smooth programmatic moves (e.g. making room for a pin's card). Everything on the map is placed from
  // `view`, so pins and picture move together. Stops as soon as the visitor touches the map.
  const viewRef = useRef(view)
  viewRef.current = view
  const anim = useRef(0)
  const stopAnimation = () => cancelAnimationFrame(anim.current)
  const panBy = useCallback(
    (dx: number, dy: number) => {
      cancelAnimationFrame(anim.current)
      const from = viewRef.current
      const to = clamp({ ...from, tx: from.tx + dx, ty: from.ty + dy })
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setView(to)
        return
      }
      const start = performance.now()
      const step = (now: number) => {
        const k = Math.min(1, (now - start) / 320)
        const e = 1 - Math.pow(1 - k, 3)
        setView({ s: to.s, tx: from.tx + (to.tx - from.tx) * e, ty: from.ty + (to.ty - from.ty) * e })
        if (k < 1) anim.current = requestAnimationFrame(step)
      }
      anim.current = requestAnimationFrame(step)
    },
    [clamp],
  )
  useEffect(() => () => cancelAnimationFrame(anim.current), [])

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
    stopAnimation()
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
    panBy,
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
