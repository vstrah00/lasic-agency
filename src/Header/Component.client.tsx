'use client'
import Link from 'next/link'
import React from 'react'

import type { Header } from '@/payload-types'

import { CMSLink } from '@/components/Link'
import { LocaleSwitcher } from '@/components/LocaleSwitcher'
import { Logo } from '@/components/Logo/Logo'
import { site } from '@/config/site'
import { type Locale, localePath } from '@/i18n/config'

interface HeaderClientProps {
  data: Header
  locale: Locale
  text: { main: string; all: string; language: string; areas: Record<string, string> }
}

export const HeaderClient: React.FC<HeaderClientProps> = ({ data, locale, text }) => {
  const navItems = data?.navItems || []
  const linkCls = 'py-1.5 text-foreground/75 transition-colors hover:text-foreground md:py-0'

  return (
    // Always dark, also in light mode: the logo is made for a dark background (owner's choice, 2026-12-20).
    // Pages can no longer switch the header's theme (the template's useHeaderTheme is ignored here).
    <header data-theme="dark" className="relative z-20 border-b bg-background text-foreground">
      {/* Phones: logo + language on the first row, links on a slim second row. From tablet width: one row. */}
      <div className="container flex flex-wrap items-center gap-x-8 gap-y-1 py-2.5 md:min-h-16 md:py-3">
        {/* The logo spells the agency's name, so it isn't repeated in text (its alt text names the link) */}
        <Link href={localePath(locale, '/')} className="flex shrink-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <Logo className="h-12 md:h-[52px]" priority sizes="68px" />
        </Link>
        <nav
          aria-label={text.main}
          className="order-last flex w-full items-center gap-x-6 overflow-x-auto whitespace-nowrap text-sm font-medium [scrollbar-width:none] md:order-none md:w-auto md:overflow-visible [&::-webkit-scrollbar]:hidden"
        >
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
