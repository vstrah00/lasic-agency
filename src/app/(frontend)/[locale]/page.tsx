import { redirect } from 'next/navigation'

import { DEFAULT_LOCALE, isLocale, localePath } from '@/i18n/config'

// The home page is the property search for now. A proper landing page is planned (see PLAN.md).
export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params
  redirect(localePath(isLocale(locale) ? locale : DEFAULT_LOCALE, '/properties'))
}
