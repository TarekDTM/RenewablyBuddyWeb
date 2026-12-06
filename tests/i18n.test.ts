import { describe, expect, it } from 'vitest'
import { dirOf, isLocale, localizePath, stripLocale } from '@/i18n/config'
import { dictionaryFor } from '@/i18n/dictionaries'

describe('locale paths', () => {
  it('strips the language prefix', () => {
    expect(stripLocale('/ar/projects/3')).toBe('/projects/3')
    expect(stripLocale('/en')).toBe('/')
    expect(stripLocale('/ar?x=1')).toBe('?x=1')
    expect(stripLocale('/arabic')).toBe('/arabic')
  })

  it('adds the language prefix to site paths only', () => {
    expect(localizePath('/projects', 'ar')).toBe('/ar/projects')
    expect(localizePath('/', 'en')).toBe('/en')
    expect(localizePath('/en/projects', 'ar')).toBe('/en/projects')
    expect(localizePath('https://example.com', 'ar')).toBe('https://example.com')
    expect(localizePath('//example.com', 'ar')).toBe('//example.com')
  })

  it('knows the supported languages and their direction', () => {
    expect(isLocale('ar')).toBe(true)
    expect(isLocale('fr')).toBe(false)
    expect(dirOf('ar')).toBe('rtl')
    expect(dirOf('en')).toBe('ltr')
  })
})

// The Arabic dictionary is typed against the English one, so a missing key
// fails the typecheck; this catches empty strings that slip through.
describe('dictionaries', () => {
  const empty = (value: unknown, path: string): string[] => {
    if (typeof value === 'string') return value.trim() === '' ? [path] : []
    if (value && typeof value === 'object') {
      return Object.entries(value).flatMap(([k, v]) => empty(v, `${path}.${k}`))
    }
    return []
  }

  it.each(['en', 'ar'] as const)('%s has no empty strings', (locale) => {
    expect(empty(dictionaryFor(locale), locale)).toEqual([])
  })
})

describe('API messages', () => {
  const ar = dictionaryFor('ar')
  const en = dictionaryFor('en')

  it('keeps the API text in English', () => {
    expect(en.errors.api('invalid authentication credentials')).toBeUndefined()
  })

  it('translates known messages and patterns into Arabic', () => {
    expect(ar.errors.api('invalid authentication credentials')).toMatch(/كلمة المرور/)
    expect(ar.errors.api('must not be more than 100 characters long')).toContain('100')
    expect(ar.errors.api('must be between -90 and 90')).toContain('-90')
    expect(ar.errors.field('email')).toBe('البريد الإلكتروني')
  })

  it('leaves unknown messages to the API text', () => {
    expect(ar.errors.api('something new')).toBeUndefined()
    expect(ar.errors.field('some_field')).toBe('some field')
  })
})
