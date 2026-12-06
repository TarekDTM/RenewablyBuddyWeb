import { en, type Dictionary } from '../i18n/dictionaries/en'

// The API answers errors as {"error": "message"} or, for validation
// failures, {"error": {"field": "message", ...}}. Its messages are in English.
export type APIErrorBody = { error: string | Record<string, string> }

export class ApiError extends Error {
  readonly status: number
  /** Per-field messages from a 422 validation failure, if any. */
  readonly fieldErrors: Record<string, string>
  /** False when the server sent no message, so the text is only the status. */
  readonly hasServerMessage: boolean

  constructor(status: number, body: unknown) {
    const error = (body as APIErrorBody | null)?.error
    const fieldErrors = error && typeof error === 'object' ? error : {}
    const fromServer =
      typeof error === 'string'
        ? error
        : Object.values(fieldErrors).length > 0
          ? Object.entries(fieldErrors)
              .map(([field, msg]) => `${field.replaceAll('_', ' ')}: ${msg}`)
              .join('\n')
          : ''
    super(fromServer || en.errors.status(status))
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
    this.hasServerMessage = fromServer !== ''
  }
}

/** A readable message for any error thrown by a request, in the page's language where we have one. */
export function errorMessage(error: unknown, t: Dictionary = en): string {
  if (error instanceof ApiError) return error.hasServerMessage ? error.message : t.errors.status(error.status)
  if (error instanceof TypeError) return t.errors.unreachable
  if (error instanceof Error) return error.message
  return t.errors.generic
}
