import { en, type Dictionary } from '../i18n/dictionaries/en'

// The API answers errors as {"error": "message", "code": "..."} or, for
// validation failures, {"error": {"field": "message"}, "code":
// "validation_failed", "fields": {"field": {"code": "...", "params": {...}}}}.
// Its messages are English; errorMessage and fieldMessage word the codes in
// the page's language where the dictionary knows them, and fall back to the
// English message otherwise.
export interface FieldDetail {
  code: string
  params?: Record<string, unknown>
}

export type APIErrorBody = {
  error: string | Record<string, string>
  code?: string
  fields?: Record<string, FieldDetail>
}

export class ApiError extends Error {
  readonly status: number
  /** The API's code for the error, e.g. invalid_credentials or validation_failed. */
  readonly code?: string
  /** Per-field English messages from a 422 validation failure, if any. */
  readonly fieldErrors: Record<string, string>
  /** Per-field codes and figures from a 422 validation failure. */
  readonly fieldDetails: Record<string, FieldDetail>
  /** False when the server sent no message, so the text is only the status. */
  readonly hasServerMessage: boolean
  /** The server's message for the whole request, when it sent one. */
  readonly serverMessage?: string

  constructor(status: number, body: unknown) {
    const parsed = body as APIErrorBody | null
    const error = parsed?.error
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
    this.code = parsed?.code
    this.fieldErrors = fieldErrors
    this.fieldDetails = parsed?.fields ?? {}
    this.hasServerMessage = fromServer !== ''
    if (typeof error === 'string') this.serverMessage = error
  }
}

/** A readable message for any error thrown by a request, in the page's language where we have one. */
export function errorMessage(error: unknown, t: Dictionary = en): string {
  if (error instanceof ApiError) {
    if (!error.hasServerMessage) return t.errors.status(error.status)
    if (error.serverMessage !== undefined) {
      return (error.code && t.errors.api(error.code)) || error.serverMessage
    }
    return Object.keys(error.fieldErrors)
      .map((field) => `${t.errors.field(field)}: ${fieldMessage(error, field, t)}`)
      .join('\n')
  }
  if (error instanceof TypeError) return t.errors.unreachable
  if (error instanceof Error) return error.message
  return t.errors.generic
}

/** The API's message about one field, in the page's language where the dictionary knows its code. */
export function fieldMessage(error: ApiError, field: string, t: Dictionary = en): string {
  const detail = error.fieldDetails[field]
  return (detail && t.errors.api(detail.code, detail.params ?? {})) || error.fieldErrors[field] || ''
}
