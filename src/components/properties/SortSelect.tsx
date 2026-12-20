'use client'

import { useRouter } from 'next/navigation'
import React from 'react'

export type SortOption = {
  value: string
  /** Short text shown on the button, e.g. "Price ↑". */
  label: string
  /** Full text in the list, e.g. "Price, low to high". */
  title: string
  href: string
}

/**
 * Sorting on phones: a button showing the current sort; tapping it opens the phone's own picker
 * (a native <select> laid over the button). Desktop uses the pill row (SortBar) instead.
 */
export function SortSelect({ options, current, label }: { options: SortOption[]; current: string; label: string }) {
  const router = useRouter()
  const active = options.find((o) => o.value === current) ?? options[0]
  return (
    <label className="relative inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-2 md:min-w-44 md:flex-none rounded-lg border bg-background px-3 text-sm font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
      <svg viewBox="0 0 24 24" className="hidden size-4 shrink-0 min-[400px]:block" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M7 20V4M3 8l4-4 4 4M17 4v16M13 16l4 4 4-4" />
      </svg>
      <span className="truncate" aria-hidden="true">
        {active?.label}
      </span>
      <svg viewBox="0 0 24 24" className="size-3.5 shrink-0 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9l6 6 6-6" />
      </svg>
      <select
        aria-label={label}
        value={current}
        onChange={(e) => {
          const next = options.find((o) => o.value === e.target.value)
          if (next) router.push(next.href, { scroll: false })
        }}
        className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.title}
          </option>
        ))}
      </select>
    </label>
  )
}
