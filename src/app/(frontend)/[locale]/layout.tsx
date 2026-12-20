import type { Metadata } from 'next'

import { cn } from '@/utilities/ui'
import { Inter } from 'next/font/google'
import { notFound } from 'next/navigation'
import React from 'react'

import { AdminBar } from '@/components/AdminBar'
import { Footer } from '@/Footer/Component'
import { Header } from '@/Header/Component'
import { DEFAULT_LOCALE, LOCALES, isLocale } from '@/i18n/config'
import { getMessages } from '@/i18n/messages'
import { Providers } from '@/providers'
import { InitTheme } from '@/providers/Theme/InitTheme'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { draftMode } from 'next/headers'

import '../globals.css'
import { getServerSideURL } from '@/utilities/getURL'
import { site } from '@/config/site'

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter', display: 'swap' })

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export default async function RootLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const { isEnabled } = await draftMode()

  return (
    <html className={cn(inter.variable)} lang={locale} suppressHydrationWarning>
      <head>
        <InitTheme />
      </head>
      <body>
        <Providers>
          <AdminBar
            adminBarProps={{
              preview: isEnabled,
            }}
          />

          <Header locale={locale} />
          {children}
          <Footer locale={locale} />
        </Providers>
      </body>
    </html>
  )
}

export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params
  const tagline = getMessages(isLocale(locale) ? locale : DEFAULT_LOCALE).meta.tagline
  return {
    metadataBase: new URL(getServerSideURL()),
    // SITE_NOINDEX=1 keeps a test deployment out of search engines until launch.
    robots: process.env.SITE_NOINDEX ? { index: false, follow: false } : undefined,
    description: tagline,
    openGraph: mergeOpenGraph({ description: tagline }),
    title: site.name,
    twitter: {
      card: 'summary_large_image',
    },
    // Made from brand/tab-icon.png by `npm run build:brand`
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
        { url: '/brand/icon-192.png', type: 'image/png', sizes: '192x192' },
      ],
      apple: { url: '/brand/apple-touch-icon.png', sizes: '180x180' },
    },
  }
}
