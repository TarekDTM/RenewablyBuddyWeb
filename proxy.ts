import { NextResponse, type NextRequest } from 'next/server'
import { defaultLocale, isLocale, LOCALE_COOKIE, locales, type Locale } from './i18n/config'

/** The visitor's language: their saved choice, else the browser's, else English. */
function preferredLocale(request: NextRequest): Locale {
  const saved = request.cookies.get(LOCALE_COOKIE)?.value
  if (isLocale(saved)) return saved
  const header = request.headers.get('accept-language') ?? ''
  const ranked = header
    .split(',')
    .map((part) => {
      const [tag, q] = part.trim().split(';q=')
      return { lang: tag.toLowerCase().split('-')[0], q: q ? Number(q) : 1 }
    })
    .filter((x) => x.lang && Number.isFinite(x.q))
    .sort((a, b) => b.q - a.q)
  for (const { lang } of ranked) {
    if (isLocale(lang)) return lang
  }
  return defaultLocale
}

/**
 * Every page lives under /en or /ar. A URL without a language, such as the
 * /activate?token=... link in emails, is redirected to the visitor's
 * language with its query kept.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hasLocale = locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))
  if (hasLocale) return

  const url = request.nextUrl.clone()
  url.pathname = `/${preferredLocale(request)}${pathname === '/' ? '' : pathname}`
  return NextResponse.redirect(url)
}

export const config = {
  // Skip Next.js internals and files with an extension (favicon.ico, images).
  matcher: ['/((?!_next|.*\\..*).*)'],
}
