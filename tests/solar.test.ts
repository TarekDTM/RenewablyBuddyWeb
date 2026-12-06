import { describe, expect, it } from 'vitest'
import { facing, schemeHasRates, suggestedSystemKWp } from '@/lib/solar'
import type { TariffScheme } from '@/network/types'

// Tariff pricing is the API's job now (POST /tariff-quote; tested in Go).
// These cover the sizing helpers that stay in the web app.

const scheme = (extra: Partial<TariffScheme>): TariffScheme => ({
  id: 1,
  title: 'test',
  currency: 'EGP',
  effective_from: '2026-04-01',
  created_at: '2026-04-01T00:00:00Z',
  version: 1,
  tiers: [],
  groups: [],
  ...extra,
})

describe('schemeHasRates', () => {
  it('needs tiers or groups', () => {
    expect(schemeHasRates(scheme({}))).toBe(false)
    expect(schemeHasRates(scheme({ tiers: [{ tier_no: 1, from_kwh: '0', to_kwh: null, rate_per_kwh: '1' }] }))).toBe(true)
  })
})

describe('suggestedSystemKWp', () => {
  it('uses the fallback yield without an estimate', () => {
    expect(suggestedSystemKWp(16.5)).toBeCloseTo(16.5 / (5.5 * 0.75), 6)
  })
})

describe('facing', () => {
  it('turns an azimuth into a compass index', () => {
    expect(typeof facing(0)).toBe('number')
    expect(facing(0)).toBe(facing(360))
  })
})
