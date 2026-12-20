import Image from 'next/image'
import React from 'react'

import { site } from '@/config/site'
import { cn } from '@/utilities/ui'

/** Size of public/brand/logo.png, made from brand/LA-logo.png by `npm run build:brand`. */
export const LOGO_WIDTH = 622
export const LOGO_HEIGHT = 480

interface Props {
  /** Set the height with a class (e.g. `h-11`); the width follows. */
  className?: string
  /** Use "" when the agency name is written next to the logo. */
  alt?: string
  /** Load straight away (logo at the top of the page). */
  priority?: boolean
  /** Displayed width, so the browser picks a small enough copy. */
  sizes?: string
}

export const Logo = ({ className, alt = site.name, priority, sizes = '64px' }: Props) => (
  <Image
    src="/brand/logo.png"
    alt={alt}
    width={LOGO_WIDTH}
    height={LOGO_HEIGHT}
    priority={priority}
    sizes={sizes}
    quality={100}
    className={cn('w-auto shrink-0', className)}
  />
)
