import { getCachedGlobal } from '@/utilities/getGlobals'
import Link from 'next/link'
import React from 'react'

import { CMSLink } from '@/components/Link'
import { site } from '@/config/site'
import { type Locale, localePath } from '@/i18n/config'
import { getMessages } from '@/i18n/messages'
import { ThemeSelector } from '@/providers/Theme/ThemeSelector'

export async function Footer({ locale }: { locale: Locale }) {
  const footerData = await getCachedGlobal('footer', 1)()
  const navItems = footerData?.navItems || []
  const t = getMessages(locale)

  return (
    <footer className="mt-auto border-t bg-background">
      <div className="container flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between">
        <div>
          <Link href={localePath(locale, '/')} className="font-bold">
            {site.name}
          </Link>
          <p className="mt-1 text-sm text-muted-foreground">{t.meta.tagline}</p>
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
