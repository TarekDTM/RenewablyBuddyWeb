/**
 * Returns `next` if it is a path on this site, otherwise `fallback`.
 * Prevents ?next=https://evil.example (or //evil.example) open redirects.
 */
export function safeRedirect(next: string | null | undefined, fallback = '/dashboard'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return fallback
  }
  return next
}
