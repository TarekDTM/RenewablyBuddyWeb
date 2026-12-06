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

// A first segment that looks like a language tag: fr, en-US, ar-eg.
// No page has a two-letter name, so this can't swallow a real route.
const LANGUAGE_SEGMENT = /^\/([a-z]{2})(?:-[a-z0-9]{2,8})?(?=\/|$)/i

/**
 * Every page lives under /en or /ar. A URL without a language, such as the
 * /activate?token=... link in emails, is redirected to the visitor's
 * language with its query kept. A URL under a language the site doesn't
 * have (/fr/projects) or a regional variant (/en-US/projects) is moved to
 * the matching language, else the visitor's, instead of a 404.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hasLocale = locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))
  if (hasLocale) return

  let rest = pathname
  let locale = preferredLocale(request)
  const tag = pathname.match(LANGUAGE_SEGMENT)
  if (tag) {
    rest = pathname.slice(tag[0].length) || '/'
    const base = tag[1].toLowerCase()
    if (isLocale(base)) locale = base
  }

  const url = request.nextUrl.clone()
  url.pathname = `/${locale}${rest === '/' ? '' : rest}`
  return NextResponse.redirect(url)
}

export const config = {
  // Skip Next.js internals and files with an extension (favicon.ico, images).
  matcher: ['/((?!_next|.*\\..*).*)'],
}
