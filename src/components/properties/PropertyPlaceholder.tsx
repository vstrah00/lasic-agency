import { cn } from '@/utilities/ui'
import React from 'react'

/** Line drawing shown when a listing has no photos yet. */
const TINTS = [
  'bg-[#e3eaf5] text-[#6f86ab]',
  'bg-[#e6eee4] text-[#748f6d]',
  'bg-[#f2eadf] text-[#9c805b]',
  'bg-[#ebe7f3] text-[#8577a6]',
  'bg-[#e3edef] text-[#688b93]',
  'bg-[#f1e7e7] text-[#a07a7a]',
]

export function PropertyPlaceholder({
  type,
  seed = 0,
  className,
}: {
  type: string
  seed?: number
  className?: string
}) {
  return (
    <div
      className={cn(
        'absolute inset-0 flex items-center justify-center',
        TINTS[Math.abs(seed) % TINTS.length],
        className,
      )}
    >
      <svg
        viewBox="0 0 120 90"
        className="w-[38%] max-w-40"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M8 85h104" />
        {type === 'house' || type === 'villa' ? (
          <>
            <path d="M25 85V45L60 18l35 27v40" />
            <path d="M52 85V62h16v23" />
            <path d="M33 52h12v10H33zM75 52h12v10H75z" />
          </>
        ) : type === 'land' ? (
          <>
            <path d="M14 85l26-34 16 18 14-12 36 28" />
            <circle cx="86" cy="26" r="8" />
          </>
        ) : (
          <>
            <rect x="32" y="12" width="56" height="73" />
            <path d="M42 24h10M68 24h10M42 38h10M68 38h10M42 52h10M68 52h10" />
            <path d="M53 85V68h14v17" />
          </>
        )}
      </svg>
    </div>
  )
}
