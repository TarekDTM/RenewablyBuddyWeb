import { intlLocale, type Locale } from './config'

/** Number and date formatting in the page's language. */
export interface Formatters {
  number: (value: number | null | undefined, digits?: number) => string
  money: (value: string | number | null | undefined, currency: string) => string
  pct: (fraction: number) => string
  date: (value: string | Date, options?: Intl.DateTimeFormatOptions) => string
  time: (value: Date, options?: Intl.DateTimeFormatOptions) => string
  dateTime: (value: string | Date) => string
  /** Short or long month name, 1 = January. */
  month: (month: number, width?: 'short' | 'long') => string
  /** "Dec 26" style label for a YYYY-MM month. */
  monthYear: (yyyyMm: string) => string
  /** "5 Dec" style label for a YYYY-MM-DD day. */
  dayMonth: (yyyyMmDd: string) => string
}

export function makeFormatters(locale: Locale): Formatters {
  const tag = intlLocale(locale)
  const number: Formatters['number'] = (value, digits = 1) => {
    if (value === null || value === undefined || !Number.isFinite(value)) return '—'
    return value.toLocaleString(tag, { maximumFractionDigits: digits, minimumFractionDigits: 0 })
  }
  return {
    number,
    money: (value, currency) => {
      if (value === null || value === undefined || value === '') return '—'
      const n = Number(value)
      if (!Number.isFinite(n)) return '—'
      const amount = n.toLocaleString(tag, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      return `${amount} ${currencyLabel(currency, locale)}`
    },
    pct: (fraction) => `${number(fraction * 100, 0)}%`,
    date: (value, options) => new Date(value).toLocaleDateString(tag, options),
    time: (value, options) => value.toLocaleTimeString(tag, options),
    dateTime: (value) => new Date(value).toLocaleString(tag),
    month: (month, width = 'short') => new Date(2001, month - 1, 1).toLocaleDateString(tag, { month: width }),
    monthYear: (yyyyMm) => {
      const [y, m] = yyyyMm.split('-').map(Number)
      return new Date(y, m - 1, 1).toLocaleDateString(tag, { month: 'short', year: '2-digit' })
    },
    dayMonth: (yyyyMmDd) => {
      const [y, m, d] = yyyyMmDd.split('-').map(Number)
      return new Date(y, m - 1, d).toLocaleDateString(tag, { day: 'numeric', month: 'short' })
    },
  }
}

/** "EGP" reads as "ج.م" in Arabic. */
export function currencyLabel(currency: string, locale: Locale): string {
  if (locale === 'ar' && currency === 'EGP') return 'ج.م'
  return currency
}
