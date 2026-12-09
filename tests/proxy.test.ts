import { describe, expect, it } from 'vitest'
import { NextRequest } from 'next/server'
import { proxy } from '@/proxy'

const redirect = (path: string, headers: Record<string, string> = {}) => {
  const res = proxy(new NextRequest(`http://localhost:3000${path}`, { headers }))
  return res?.headers.get('location') ?? null
}

describe('proxy', () => {
  it('leaves localized URLs alone', () => {
    expect(redirect('/ar/projects')).toBeNull()
    expect(redirect('/en')).toBeNull()
  })

  it('sends bare URLs to the browser language, keeping the query', () => {
    expect(redirect('/activate?token=abc', { 'accept-language': 'ar-EG,ar;q=0.9,en;q=0.8' })).toBe(
      'http://localhost:3000/ar/activate?token=abc',
    )
    expect(redirect('/', { 'accept-language': 'de-DE' })).toBe('http://localhost:3000/en')
  })

  it('prefers the saved language over the browser', () => {
    expect(redirect('/projects', { cookie: 'NEXT_LOCALE=ar', 'accept-language': 'en' })).toBe(
      'http://localhost:3000/ar/projects',
    )
  })

  it('moves unsupported and regional language prefixes', () => {
    expect(redirect('/fr/projects')).toBe('http://localhost:3000/en/projects')
    expect(redirect('/en-US/projects?x=1')).toBe('http://localhost:3000/en/projects?x=1')
    expect(redirect('/AR-EG')).toBe('http://localhost:3000/ar')
  })
})
