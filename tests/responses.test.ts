import { describe, expect, it } from 'vitest'
import { dictionaryFor } from '@/i18n/dictionaries'
import { ApiError, errorMessage } from '@/network/responses'

const ar = dictionaryFor('ar')

describe('errorMessage', () => {
  it('shows a whole-request message in the page language', () => {
    const err = new ApiError(401, { error: 'invalid authentication credentials' })
    expect(errorMessage(err)).toBe('invalid authentication credentials')
    expect(errorMessage(err, ar)).toBe(ar.errors.api('invalid authentication credentials'))
  })

  it('names fields and translates their messages', () => {
    const err = new ApiError(422, { error: { email: 'a user with this email already exists', zzz: 'odd' } })
    expect(errorMessage(err)).toBe('email: a user with this email already exists\nzzz: odd')
    expect(errorMessage(err, ar)).toBe(`البريد الإلكتروني: ${ar.errors.api('a user with this email already exists')}\nzzz: odd`)
  })

  it('falls back to the status when the server sent nothing', () => {
    expect(errorMessage(new ApiError(502, null), ar)).toBe(ar.errors.status(502))
  })
})
