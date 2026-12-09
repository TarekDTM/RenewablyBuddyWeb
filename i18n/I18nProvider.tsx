'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { dirOf, type Locale } from './config'
import { makeFormatters, type Formatters } from './format'
import { DICTIONARIES, type Dictionary } from './dictionaries'

interface I18n {
  locale: Locale
  dir: 'rtl' | 'ltr'
  /** Every string on the page, in the page's language. */
  t: Dictionary
  /** Numbers, money and dates in the page's language. */
  f: Formatters
}

const I18nContext = createContext<I18n | null>(null)

/** Gives client components the page's language. Rendered by app/[lang]/layout.tsx. */
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo<I18n>(
    () => ({ locale, dir: dirOf(locale), t: DICTIONARIES[locale], f: makeFormatters(locale) }),
    [locale],
  )
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}
