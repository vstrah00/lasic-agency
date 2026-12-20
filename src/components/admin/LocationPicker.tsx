'use client'

import { Button, useField } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import { usePanZoom } from '@/components/map/usePanZoom'
import { MAP_HEIGHT, MAP_IMAGE, MAP_WIDTH, isInArea } from '@/lib/map/area'
import { googleMapsDirections } from '@/lib/map/links'
import { parseCoordinates } from '@/lib/map/parseCoordinates'

type Settlement = { name: string; latitude?: number | null; longitude?: number | null }

const round = (n: number) => Math.round(n * 1e6) / 1e6

/**
 * Admin: set a listing's position by clicking our map, or by pasting coordinates or a
 * Google / Apple Maps link. Fills the Latitude and Longitude fields below it.
 * (Styled with Payload's admin variables: the website's Tailwind styles aren't loaded here.)
 */
export function LocationPicker() {
  const lat = useField<number | null>({ path: 'latitude' })
  const lng = useField<number | null>({ path: 'longitude' })
  const locationId = useField<number | string | { id: number } | null>({ path: 'location' }).value
  const [settlement, setSettlement] = useState<Settlement | null>(null)
  const [paste, setPaste] = useState('')
  const [message, setMessage] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null)

  // Load the chosen settlement, for "use the settlement centre" and the first map view.
  useEffect(() => {
    const id = typeof locationId === 'object' && locationId ? locationId.id : locationId
    if (!id) return setSettlement(null)
    let cancelled = false
    fetch(`/api/locations/${id}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((doc) => !cancelled && setSettlement(doc))
      .catch(() => !cancelled && setSettlement(null))
    return () => {
      cancelled = true
    }
  }, [locationId])

  const has = lat.value != null && lng.value != null
  const inArea = has && isInArea(lat.value, lng.value)

  const setPosition = (p: { lat: number; lng: number }, recenter = false) => {
    lat.setValue(round(p.lat))
    lng.setValue(round(p.lng))
    if (recenter && isInArea(p.lat, p.lng)) map.centerOn(p.lat, p.lng)
  }

  const map = usePanZoom({
    wheel: 'always',
    focus: has
      ? { lat: lat.value as number, lng: lng.value as number, zoom: 6 }
      : settlement && isInArea(settlement.latitude, settlement.longitude)
        ? { lat: settlement.latitude as number, lng: settlement.longitude as number, zoom: 4 }
        : null,
    onTap: (_, pos) => {
      setPosition(pos)
      setMessage(null)
    },
  })

  const applyPaste = () => {
    const p = parseCoordinates(paste)
    if (!p) {
      setMessage({
        tone: 'error',
        text: /goo\.gl|app\.goo/.test(paste)
          ? 'Short share links don’t contain the position. Open the link, then copy the full address from the browser bar — or copy the coordinates.'
          : 'No coordinates found. Paste something like 43.49352, 16.26420 or a Google / Apple Maps link.',
      })
      return
    }
    setPosition(p, true)
    setPaste('')
    setMessage(
      isInArea(p.lat, p.lng)
        ? { tone: 'ok', text: 'Position set.' }
        : { tone: 'error', text: 'Position set, but it is outside our Trogir/Okrug map, so it won’t show on the website map.' },
    )
  }

  const pin = has && inArea ? map.toScreen(lat.value as number, lng.value as number) : null
  const muted = { color: 'var(--theme-elevation-500)' }
  const smallBtn: React.CSSProperties = {
    width: 34,
    height: 34,
    display: 'grid',
    placeItems: 'center',
    border: 0,
    background: '#fff',
    color: '#18181b',
    fontSize: 20,
    lineHeight: 1,
    cursor: 'pointer',
  }

  return (
    <div style={{ marginBottom: 'var(--base)' }}>
      <div className="field-label" style={{ marginBottom: 4 }}>
        Map position
      </div>
      <p style={{ ...muted, margin: '0 0 10px' }}>
        Click the map to place the property (scroll to zoom, drag to move), or paste coordinates or a Google / Apple
        Maps link. Directions links on the website are made from this automatically.
      </p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
        <input
          type="text"
          value={paste}
          aria-label="Paste coordinates or a map link"
          placeholder="43.49352, 16.26420  or  https://www.google.com/maps/…"
          onChange={(e) => setPaste(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              applyPaste()
            }
          }}
          style={{
            flex: '1 1 320px',
            height: 40,
            padding: '0 12px',
            border: '1px solid var(--theme-elevation-150)',
            borderRadius: 'var(--style-radius-s, 4px)',
            background: 'var(--theme-input-bg, var(--theme-elevation-0))',
            color: 'var(--theme-elevation-800)',
            font: 'inherit',
          }}
        />
        <Button type="button" buttonStyle="secondary" size="small" margin={false} onClick={applyPaste}>
          Use this position
        </Button>
      </div>
      {message && (
        <p
          role="status"
          style={{ margin: '0 0 8px', color: message.tone === 'error' ? 'var(--theme-error-500)' : 'var(--theme-success-500)' }}
        >
          {message.text}
        </p>
      )}

      <div
        ref={map.box}
        tabIndex={0}
        role="application"
        aria-label="Map: click to place the property"
        onKeyDown={(e) => map.onKey(e)}
        {...map.pointerHandlers}
        style={{
          position: 'relative',
          height: 400,
          overflow: 'clip',
          borderRadius: 'var(--style-radius-m, 6px)',
          border: '1px solid var(--theme-elevation-150)',
          background: '#bfdcea',
          cursor: map.dragging ? 'grabbing' : 'crosshair',
          touchAction: 'none',
          userSelect: 'none',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={MAP_IMAGE}
          alt=""
          width={MAP_WIDTH}
          height={MAP_HEIGHT}
          draggable={false}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: MAP_WIDTH,
            height: MAP_HEIGHT,
            maxWidth: 'none',
            pointerEvents: 'none',
            transformOrigin: '0 0',
            transform: `translate(${map.view.tx}px, ${map.view.ty}px) scale(${map.view.s})`,
            opacity: map.size ? 1 : 0,
          }}
        />
        {pin && (
          <svg
            viewBox="0 0 24 32"
            width={28}
            height={38}
            aria-hidden="true"
            style={{ position: 'absolute', left: pin.x - 14, top: pin.y - 38, pointerEvents: 'none', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.4))' }}
          >
            <path d="M12 31s10-10.6 10-18.5A10 10 0 0 0 2 12.5C2 20.4 12 31 12 31z" fill="#dc2626" stroke="#fff" strokeWidth="2" />
            <circle cx="12" cy="12.5" r="3.6" fill="#fff" />
          </svg>
        )}
        <div
          style={{
            position: 'absolute',
            right: 10,
            top: 10,
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 6,
            overflow: 'hidden',
            boxShadow: '0 1px 4px rgba(0,0,0,.25)',
          }}
        >
          <button type="button" aria-label="Zoom in" style={smallBtn} onClick={() => map.zoomCenter(1.6)}>
            +
          </button>
          <button type="button" aria-label="Zoom out" style={{ ...smallBtn, borderTop: '1px solid #e4e4e7' }} onClick={() => map.zoomCenter(1 / 1.6)}>
            −
          </button>
        </div>
        <span
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            padding: '1px 6px',
            fontSize: 10,
            background: 'rgba(255,255,255,.85)',
            color: '#3f3f46',
            borderTopLeftRadius: 4,
          }}
        >
          © OpenStreetMap contributors
        </span>
      </div>

      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
        <span style={has ? undefined : muted}>
          {has ? `Position: ${(lat.value as number).toFixed(5)}, ${(lng.value as number).toFixed(5)}` : 'No position set yet.'}
        </span>
        {settlement && isInArea(settlement.latitude, settlement.longitude) && (
          <Button
            type="button"
            buttonStyle="secondary"
            size="small"
            margin={false}
            onClick={() => setPosition({ lat: settlement.latitude as number, lng: settlement.longitude as number }, true)}
          >
            Use the centre of {settlement.name}
          </Button>
        )}
        {has && (
          <a href={googleMapsDirections(lat.value as number, lng.value as number)} target="_blank" rel="noopener noreferrer">
            Check in Google Maps
          </a>
        )}
        {has && (
          <Button
            type="button"
            buttonStyle="subtle"
            size="small"
            margin={false}
            onClick={() => {
              lat.setValue(null)
              lng.setValue(null)
            }}
          >
            Clear
          </Button>
        )}
      </div>
    </div>
  )
}
