import { getCachedGlobal } from '@/utilities/getGlobals'
import Link from 'next/link'
import React from 'react'

import { CMSLink } from '@/components/Link'
import { Logo } from '@/components/Logo/Logo'
import { type Locale, localePath } from '@/i18n/config'
import { getMessages } from '@/i18n/messages'
import { ThemeSelector } from '@/providers/Theme/ThemeSelector'

export async function Footer({ locale }: { locale: Locale }) {
  const footerData = await getCachedGlobal('footer', 1)()
  const navItems = footerData?.navItems || []
  const t = getMessages(locale)

  return (
    // Always dark, like the header (the logo is made for a dark background).
    <footer data-theme="dark" className="mt-auto border-t bg-background text-foreground">
      <div className="container flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <Link href={localePath(locale, '/')} className="shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <Logo className="h-16" sizes="84px" />
          </Link>
          <p className="text-sm text-muted-foreground">{t.meta.tagline}</p>
        </div>
        <div className="flex flex-col-reverse items-start gap-4 md:flex-row md:items-center">
          <ThemeSelector />
          <nav aria-label={t.nav.footer} className="flex flex-col gap-4 text-sm md:flex-row">
            {navItems.map(({ link }, i) => (
              <CMSLink key={i} {...link} />
            ))}
          </nav>
        </div>
      </div>
    </footer>
  )
}
