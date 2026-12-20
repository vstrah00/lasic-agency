import { HeaderClient } from './Component.client'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { getMessages } from '@/i18n/messages'
import type { Locale } from '@/i18n/config'
import React from 'react'

export async function Header({ locale }: { locale: Locale }) {
  const headerData = await getCachedGlobal('header', 1)()
  const t = getMessages(locale)

  return (
    <HeaderClient
      data={headerData}
      locale={locale}
      text={{ main: t.nav.main, all: t.nav.all, language: t.nav.language, areas: t.areas }}
    />
  )
}
