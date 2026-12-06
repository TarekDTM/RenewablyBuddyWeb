import { describe, expect, it } from 'vitest'
import { dictionaryFor } from '@/i18n/dictionaries'
import { ApiError, errorMessage, fieldMessage } from '@/network/responses'

const ar = dictionaryFor('ar')

describe('errorMessage', () => {
  it('words a whole-request error by its code', () => {
    const err = new ApiError(401, { error: 'invalid authentication credentials', code: 'invalid_credentials' })
    expect(errorMessage(err)).toBe('invalid authentication credentials')
    expect(errorMessage(err, ar)).toBe(ar.errors.api('invalid_credentials'))
  })

  it('falls back to the English message for an unknown code', () => {
    const err = new ApiError(400, { error: 'body contains badly-formed JSON', code: 'something_new' })
    expect(errorMessage(err, ar)).toBe('body contains badly-formed JSON')
  })

  it('names fields and words their codes', () => {
    const err = new ApiError(422, {
      error: { email: 'a user with this email already exists', zzz: 'odd' },
      code: 'validation_failed',
      fields: { email: { code: 'email_taken' }, zzz: { code: 'invalid' } },
    })
    expect(errorMessage(err)).toBe('email: a user with this email already exists\nzzz: odd')
    expect(errorMessage(err, ar)).toBe(`البريد الإلكتروني: ${ar.errors.api('email_taken')}\nzzz: odd`)
    expect(fieldMessage(err, 'email', ar)).toBe(ar.errors.api('email_taken'))
  })

  it('falls back to the status when the server sent nothing', () => {
    expect(errorMessage(new ApiError(502, null), ar)).toBe(ar.errors.status(502))
  })
})
