import type { Locale } from '../config'
import { ar } from './ar'
import { en, type Dictionary } from './en'

export const DICTIONARIES: Record<Locale, Dictionary> = { en, ar }

/** The dictionary for a locale; usable from server and client components. */
export function dictionaryFor(locale: Locale): Dictionary {
  return DICTIONARIES[locale]
}

export type { Dictionary }
