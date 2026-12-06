// Languages the web app is translated into. Every page lives under
// /[lang]/..., and proxy.ts sends bare URLs to the visitor's language.

export const locales = ['en', 'ar'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'en'

/** Cookie that remembers the visitor's choice (set by the language switch). */
export const LOCALE_COOKIE = 'NEXT_LOCALE'

export function isLocale(value: string | undefined | null): value is Locale {
  return (locales as readonly string[]).includes(value ?? '')
}

export function dirOf(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr'
}

/**
 * BCP 47 tag used for numbers and dates. Arabic uses Western digits
 * (-u-nu-latn): kWh, kWp and money read more easily next to Latin units,
 * and it matches what electricity bills print. Drop the suffix for
 * Arabic-Indic digits.
 */
export function intlLocale(locale: Locale): string {
  return locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB'
}

// A path that starts with a language: /ar, /ar/..., /ar?x, /ar#x.
const PREFIX = new RegExp(`^/(${locales.join('|')})(?=/|$|[?#])`)

/** Removes a leading /en or /ar from a path. */
export function stripLocale(path: string): string {
  const match = path.match(PREFIX)
  return match ? path.slice(match[0].length) || '/' : path
}

/** Puts a path under the locale, unless it already has one or isn't a site path. */
export function localizePath(path: string, locale: Locale): string {
  if (!path.startsWith('/') || path.startsWith('//')) return path
  if (PREFIX.test(path)) return path
  return path === '/' ? `/${locale}` : `/${locale}${path}`
}
