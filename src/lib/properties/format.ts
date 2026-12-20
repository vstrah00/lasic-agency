import { INTL_LOCALE, type Locale } from '@/i18n/config'

const cache = new Map<string, Intl.NumberFormat>()
const nf = (locale: Locale, opts: Intl.NumberFormatOptions) => {
  const key = `${locale}|${JSON.stringify(opts)}`
  if (!cache.has(key)) cache.set(key, new Intl.NumberFormat(INTL_LOCALE[locale], opts))
  return cache.get(key)!
}

/** €149,000 (en) · 149.000 € (hr, de) */
export const formatPrice = (n: number | null | undefined, locale: Locale) =>
  n == null ? '' : nf(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)

export const formatPpm = (n: number | null | undefined, locale: Locale) =>
  n == null ? '' : `${formatPrice(n, locale)}/m²`

export const formatArea = (n: number | null | undefined, locale: Locale) =>
  n == null ? '' : `${nf(locale, {}).format(n)} m²`

/** 120 m · 1.2 km (en) · 1,2 km (hr, de) */
export const formatDistance = (m: number | null | undefined, locale: Locale) => {
  if (m == null) return ''
  return m >= 1000 ? `${nf(locale, { maximumFractionDigits: 1 }).format(m / 1000)} km` : `${m} m`
}

/** Short price for map pins: €149k, €1.35M */
export const shortPrice = (n: number) =>
  n >= 1_000_000 ? `€${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M` : `€${Math.round(n / 1000)}k`

/** "2 days ago", "yesterday" — in the visitor's language. */
export function relativeDay(date: string | null | undefined, locale: Locale): string {
  if (!date) return ''
  const rtf = new Intl.RelativeTimeFormat(INTL_LOCALE[locale], { numeric: 'auto' })
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000)
  if (days < 31) return rtf.format(-Math.max(0, days), 'day')
  return rtf.format(-Math.floor(days / 30), 'month')
}

export const isNew = (date: string | null | undefined, days = 7) =>
  !!date && Date.now() - new Date(date).getTime() < days * 86_400_000
