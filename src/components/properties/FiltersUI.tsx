'use client'

import React, { createContext, useContext, useRef, useState } from 'react'

type FiltersUI = {
  open: boolean
  setOpen: (open: boolean) => void
  /** The phone toolbar's Filters button, so focus can return to it when the panel closes. */
  buttonRef: React.RefObject<HTMLButtonElement | null>
}

const Ctx = createContext<FiltersUI | null>(null)

/** Shares "filters panel open" between the phone toolbar's button and the panel (phones and tablets only). */
export function FiltersUIProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  return <Ctx.Provider value={{ open, setOpen, buttonRef }}>{children}</Ctx.Provider>
}

export function useFiltersUI(): FiltersUI {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useFiltersUI must be used inside <FiltersUIProvider>')
  return ctx
}

/** "Filters" button in the phone toolbar: opens the full-screen filters panel. */
export function FiltersButton({ label, active }: { label: string; active: number }) {
  const { open, setOpen, buttonRef } = useFiltersUI()
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={() => setOpen(true)}
      aria-expanded={open}
      aria-controls="property-filters"
      aria-haspopup="dialog"
      className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border bg-background px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
        <path d="M4 6h16M7 12h10M10 18h4" />
      </svg>
      <span className="truncate">{label}</span>
      {active > 0 && (
        <span className="rounded-full bg-primary px-1.5 py-0.5 text-xs leading-none text-primary-foreground">{active}</span>
      )}
    </button>
  )
}
