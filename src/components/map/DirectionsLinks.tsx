import React from 'react'

import type { DirectionsLinks as Links } from '@/lib/map/links'
import { cn } from '@/utilities/ui'

export type DirectionsText = { directions: string; google: string; apple: string; opensInNewTab: string }

/** "Get directions: [Google Maps] [Apple Maps]" — opens the visitor's maps app with a route to the property. */
export function DirectionsLinks({
  links,
  text,
  compact,
  hideLabel,
  className,
}: {
  links: Links
  text: DirectionsText
  compact?: boolean
  /** Keep the "Get directions" heading for screen readers only (tight spaces such as the map card). */
  hideLabel?: boolean
  className?: string
}) {
  const btn = cn(
    'inline-flex items-center justify-center gap-2 rounded-lg border bg-background font-semibold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
    compact ? 'h-9 px-3 text-[13px]' : 'h-11 px-4 text-sm',
  )
  const icon = (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-primary" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true">
      <path d="M3 11l18-8-8 18-2-8-8-2z" />
    </svg>
  )
  return (
    <div className={className}>
      <p className={cn('font-medium text-muted-foreground', compact ? 'mb-1.5 text-xs' : 'mb-2 text-sm', hideLabel && 'sr-only')}>
        {text.directions}
      </p>
      <div className={cn('grid grid-cols-2', compact ? 'gap-2' : 'gap-3')}>
        <a href={links.google} target="_blank" rel="noopener noreferrer" className={btn}>
          {icon}
          {text.google}
          <span className="sr-only"> {text.opensInNewTab}</span>
        </a>
        <a href={links.apple} target="_blank" rel="noopener noreferrer" className={btn}>
          {icon}
          {text.apple}
          <span className="sr-only"> {text.opensInNewTab}</span>
        </a>
      </div>
    </div>
  )
}
