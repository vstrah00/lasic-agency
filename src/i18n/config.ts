/**
 * Site languages. URLs carry the language: /hr/…, /en/…, /de/…
 * Croatian is the default; visitors without a saved choice get the best match for their browser.
 */
export const LOCALES = ['hr', 'en', 'de'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'hr'
export const LOCALE_COOKIE = 'NEXT_LOCALE'

export const LOCALE_NAMES: Record<Locale, string> = { hr: 'Hrvatski', en: 'English', de: 'Deutsch' }

/** Full locale used for number, currency and date formatting. */
export const INTL_LOCALE: Record<Locale, string> = { hr: 'hr-HR', en: 'en-IE', de: 'de-DE' }

export const isLocale = (value: string | undefined | null): value is Locale =>
  !!value && (LOCALES as readonly string[]).includes(value)

/** Picks the best supported language from an Accept-Language header. */
export function pickLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE
  const ranked = acceptLanguage
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';')
      const q = params.find((p) => p.trim().startsWith('q='))
      return { lang: tag.toLowerCase().split('-')[0], q: q ? Number(q.split('=')[1]) || 0 : 1 }
    })
    .sort((a, b) => b.q - a.q)
  // Bosnian, Serbian and Montenegrin speakers read Croatian; Austrians/Swiss are covered by "de".
  const alias: Record<string, Locale> = { bs: 'hr', sr: 'hr', sh: 'hr', cnr: 'hr' }
  for (const { lang } of ranked) {
    if (isLocale(lang)) return lang
    if (alias[lang]) return alias[lang]
  }
  return DEFAULT_LOCALE
}

/** Adds the language to an internal path: localePath('de', '/properties') → '/de/properties'. */
export const localePath = (locale: Locale, path: string) =>
  `/${locale}${path === '/' ? '' : path.startsWith('/') ? path : `/${path}`}`

/** Replaces `{name}` placeholders. */
export const fill = (template: string, vars: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`))

export type PluralForms = { one: string; few?: string; other: string }

/** Picks the right plural form (Croatian has three: 1 nekretnina, 2 nekretnine, 5 nekretnina). */
export function plural(locale: Locale, n: number, forms: PluralForms): string {
  const cat = new Intl.PluralRules(INTL_LOCALE[locale]).select(n)
  const form = cat === 'one' ? forms.one : cat === 'few' ? (forms.few ?? forms.other) : forms.other
  return fill(form, { n })
}
