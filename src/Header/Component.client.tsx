'use client'
import { useHeaderTheme } from '@/providers/HeaderTheme'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useEffect, useState } from 'react'

import type { Header } from '@/payload-types'

import { CMSLink } from '@/components/Link'
import { LocaleSwitcher } from '@/components/LocaleSwitcher'
import { site } from '@/config/site'
import { type Locale, localePath } from '@/i18n/config'

interface HeaderClientProps {
  data: Header
  locale: Locale
  text: { main: string; all: string; language: string; areas: Record<string, string> }
}

export const HeaderClient: React.FC<HeaderClientProps> = ({ data, locale, text }) => {
  /* Storing the value in a useState to avoid hydration errors */
  const [theme, setTheme] = useState<string | null>(null)
  const { headerTheme, setHeaderTheme } = useHeaderTheme()
  const pathname = usePathname()

  useEffect(() => {
    setHeaderTheme(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    if (headerTheme && headerTheme !== theme) setTheme(headerTheme)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headerTheme])

  const navItems = data?.navItems || []
  const linkCls = 'text-foreground/75 transition-colors hover:text-foreground'

  return (
    <header
      className="relative z-20 border-b bg-background"
      {...(theme ? { 'data-theme': theme } : {})}
    >
      <div className="container flex min-h-16 flex-wrap items-center gap-x-8 gap-y-2 py-3">
        <Link href={localePath(locale, '/')} className="flex items-center gap-2.5 text-[17px] font-bold">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 11l9-7 9 7" />
              <path d="M5 10v10h14V10" />
            </svg>
          </span>
          {site.name}
        </Link>
        <nav aria-label={text.main} className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm font-medium">
          <Link href={localePath(locale, '/properties')} className={linkCls}>
            {text.all}
          </Link>
          {site.areas.map((a) => (
            <Link key={a.value} href={localePath(locale, `/properties?area=${a.value}`)} className={linkCls}>
              {text.areas[a.value] ?? a.label}
            </Link>
          ))}
          {navItems.map(({ link }, i) => (
            <CMSLink key={i} {...link} appearance="inline" className={linkCls} />
          ))}
        </nav>
        <div className="ml-auto">
          <LocaleSwitcher locale={locale} label={text.language} />
        </div>
      </div>
    </header>
  )
}
