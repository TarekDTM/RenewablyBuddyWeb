import { describe, expect, it } from 'vitest'
import { monthlyKWhFromBill, schemeCost, schemeHasRates, tieredCost } from '@/lib/solar'
import { commercial, progressive, residential } from './tariffs'

// Bills worked out by hand from the EgyptERA table; the Go tests in
// internal/data/tariffseed_test.go check the same numbers on the API side.
describe('schemeCost', () => {
  it.each([
    [0, 9], // zero and closed fee
    [40, 28.2],
    [50, 35],
    [80, 59.4],
    [100, 75],
    [150, 148.5], // cheap bands lost above 100 kWh
    [300, 356],
    [500, 730],
    [700, 1495],
    [1200, 3136],
  ])('prices %d kWh of residential use at %d EGP', (kwh, bill) => {
    expect(schemeCost(residential, kwh)).toBeCloseTo(bill, 6)
  })

  it.each([
    [0, 9],
    [100, 170], // 162 + 5 fee + 3 stamp
    [200, 453],
    [800, 2181],
    [2000, 5680],
  ])('adds the stamp to commercial use: %d kWh costs %d EGP', (kwh, bill) => {
    expect(schemeCost(commercial, kwh)).toBeCloseTo(bill, 6)
  })

  it('prices a scheme without groups progressively', () => {
    expect(schemeCost(progressive, 250)).toBe(100 + 150 * 2)
    expect(tieredCost(progressive.tiers, 50)).toBe(50)
  })

  it('knows when a scheme has no rates', () => {
    expect(schemeHasRates({ ...progressive, tiers: [] })).toBe(false)
    expect(schemeHasRates(residential)).toBe(true)
  })
})

describe('monthlyKWhFromBill', () => {
  const project = { flat_electricity_rate: null, tariff_scheme_id: 1 }

  it.each([35, 75, 356, 730, 1495, 3136])('finds the use behind a %d EGP residential bill', (bill) => {
    const kwh = monthlyKWhFromBill(bill, project, residential)
    expect(kwh).not.toBeNull()
    expect(schemeCost(residential, kwh!)).toBeCloseTo(bill, 4)
  })

  it('round-trips commercial bills with the stamp', () => {
    const kwh = monthlyKWhFromBill(2181, project, commercial)!
    expect(kwh).toBeCloseTo(800, 3)
  })

  it('uses the flat rate when the project has no scheme', () => {
    expect(monthlyKWhFromBill(300, { flat_electricity_rate: '1.5', tariff_scheme_id: null })).toBe(200)
  })

  it('returns null without usable rates', () => {
    expect(monthlyKWhFromBill(100, project)).toBeNull()
    expect(monthlyKWhFromBill(100, { flat_electricity_rate: null, tariff_scheme_id: null })).toBeNull()
  })

  it('returns 0 for a zero bill', () => {
    expect(monthlyKWhFromBill(0, project, residential)).toBe(0)
  })
})
