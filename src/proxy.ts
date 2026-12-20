import { type NextRequest, NextResponse } from 'next/server'

import { LOCALE_COOKIE, isLocale, pickLocale } from './i18n/config'

/**
 * Every public page lives under /hr, /en or /de. A URL without a language
 * (e.g. "/properties" or an old link) is redirected to the visitor's saved choice,
 * else to the best match for their browser language, else Croatian.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const first = pathname.split('/')[1]

  if (isLocale(first)) {
    const res = NextResponse.next()
    if (request.cookies.get(LOCALE_COOKIE)?.value !== first) {
      res.cookies.set(LOCALE_COOKIE, first, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
    }
    return res
  }

  const saved = request.cookies.get(LOCALE_COOKIE)?.value
  const locale = isLocale(saved) ? saved : pickLocale(request.headers.get('accept-language'))
  const url = request.nextUrl.clone()
  url.pathname = `/${locale}${pathname === '/' ? '' : pathname}`
  return NextResponse.redirect(url)
}

export const config = {
  // Not for the admin, the API, Next.js internals, preview/seed routes or files with an extension.
  matcher: ['/((?!admin|api|_next|next/|.*\\..*).*)'],
}
