'use client'

import NextLink from 'next/link'
import { usePathname as useNextPathname, useRouter as useNextRouter } from 'next/navigation'
import { forwardRef, useMemo, type ComponentProps } from 'react'
import { LOCALE_COOKIE, localizePath, locales, stripLocale, type Locale } from './config'
import { useI18n } from './I18nProvider'

type LinkProps = ComponentProps<typeof NextLink>

/** next/link that keeps the visitor in their language: href="/dashboard" goes to /ar/dashboard in Arabic. */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ href, ...props }, ref) {
  const { locale } = useI18n()
  const localized = typeof href === 'string' ? localizePath(href, locale) : href
  return <NextLink ref={ref} href={localized} {...props} />
})

/** useRouter whose push and replace keep the current language. */
export function useRouter() {
  const router = useNextRouter()
  const { locale } = useI18n()
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) => router.push(localizePath(href, locale), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) =>
        router.replace(localizePath(href, locale), options),
    }),
    [router, locale],
  )
}

/** The current path without its language prefix, e.g. "/dashboard". */
export function usePathname(): string {
  return stripLocale(useNextPathname() ?? '/')
}

/** The full current path, language prefix included, for ?next= links. */
export function useFullPathname(): string {
  return useNextPathname() ?? '/'
}

/** Switches to another language on the same page and remembers the choice. */
export function useSwitchLocale() {
  const router = useNextRouter()
  const path = usePathname()
  return (to: Locale) => {
    document.cookie = `${LOCALE_COOKIE}=${to}; path=/; max-age=31536000; samesite=lax`
    const query = typeof window === 'undefined' ? '' : window.location.search
    router.replace(localizePath(path, to) + query)
  }
}

export { locales }
