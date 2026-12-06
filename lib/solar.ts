import type { Project, SolarEstimate, TariffScheme, TariffTier } from '../network/types'

// Fallback sizing assumptions, used only when the site's location (and so
// its PVGIS estimate) is unknown, and shown to the user when they are.
export const PEAK_SUN_HOURS = 5.5
// Share of panel rating that reaches the loads after heat, inverter,
// wiring and dust losses.
export const PERFORMANCE_RATIO = 0.75
/** kWh a day per kWp under the fallback assumptions. */
export const FALLBACK_DAILY_KWH_PER_KWP = PEAK_SUN_HOURS * PERFORMANCE_RATIO
export const DAYS_PER_MONTH = 30

/** Cost of `kwh` under progressive tiers: each band is priced at its own rate. */
export function tieredCost(tiers: TariffTier[], kwh: number): number {
  let total = 0
  for (const tier of tiers) {
    const from = Number(tier.from_kwh)
    if (kwh <= from) continue
    const to = tier.to_kwh === null ? Infinity : Number(tier.to_kwh)
    total += (Math.min(kwh, to) - from) * Number(tier.rate_per_kwh)
  }
  return total
}

/** True when the scheme has rates the bill can be priced with. */
export function schemeHasRates(scheme: TariffScheme): boolean {
  return scheme.tiers.length > 0 || (scheme.groups?.length ?? 0) > 0
}

/**
 * A month's bill for `kwh` under the scheme (same rule as the API): with
 * consumption groups, the group the month falls in prices the whole month
 * with its tiers and adds its fee; otherwise the progressive tiers. The
 * stamp is added on every kWh, and a month with no consumption costs the
 * scheme's zero-consumption fee when it has one.
 */
export function schemeCost(scheme: TariffScheme, kwh: number): number {
  if (!(kwh > 0) && scheme.zero_month_fee != null) return Number(scheme.zero_month_fee)
  const stamp = kwh > 0 ? Number(scheme.stamp_per_kwh ?? 0) * kwh : 0
  const groups = scheme.groups ?? []
  if (groups.length > 0) {
    const group = groups.find((g) => g.to_kwh === null || kwh <= Number(g.to_kwh)) ?? groups[groups.length - 1]
    return tieredCost(group.tiers, kwh) + Number(group.monthly_fee) + stamp
  }
  return tieredCost(scheme.tiers, kwh) + stamp
}

/**
 * Monthly kWh that would produce `bill` under the project's tariff, or null
 * when the tariff is unknown. Above 0 kWh the cost never falls as use
 * rises, so a binary search finds it for tiered and grouped tariffs alike
 * (the zero-consumption fee only prices exactly 0 kWh, so it is left out).
 * A bill below the smallest group's fee gives 0.
 */
export function monthlyKWhFromBill(
  bill: number,
  project: Pick<Project, 'flat_electricity_rate' | 'tariff_scheme_id'>,
  scheme?: TariffScheme,
): number | null {
  if (!(bill > 0)) return bill === 0 ? 0 : null
  if (project.tariff_scheme_id !== null) {
    if (!scheme || !schemeHasRates(scheme)) return null
    let low = 0
    let high = 1000
    while (schemeCost(scheme, high) < bill) {
      high *= 2
      if (high > 1e9) return null
    }
    for (let i = 0; i < 60; i++) {
      const mid = (low + high) / 2
      if (schemeCost(scheme, mid) < bill) low = mid
      else high = mid
    }
    return high
  }
  const flat = project.flat_electricity_rate === null ? NaN : Number(project.flat_electricity_rate)
  return flat > 0 ? bill / flat : null
}

/**
 * Panel capacity (kWp) that would cover `dailyKWh` on an average day of the
 * year. With a PVGIS estimate this uses the location's real yield (already
 * net of system losses); otherwise the fallback assumptions.
 */
export function suggestedSystemKWp(dailyKWh: number, estimate?: SolarEstimate | null): number {
  return dailyKWh / (estimate ? estimate.daily_kwh_per_kwp : FALLBACK_DAILY_KWH_PER_KWP)
}

/** The months with the lowest and highest yield across the year. */
export function yieldRange(estimate: SolarEstimate): {
  low: { month: number; kwh: number }
  high: { month: number; kwh: number }
} {
  const sorted = [...estimate.months].sort((a, b) => a.daily_kwh_per_kwp - b.daily_kwh_per_kwp)
  const low = sorted[0]
  const high = sorted[sorted.length - 1]
  return {
    low: { month: low.month, kwh: low.daily_kwh_per_kwp },
    high: { month: high.month, kwh: high.daily_kwh_per_kwp },
  }
}

/**
 * Compass direction (0 = north, 1 = north-east, ... 7 = north-west) for
 * PVGIS's aspect (0 = south, 90 = west, -90 = east). Index into the
 * dictionary's plan.directions.
 */
export function facing(azimuthDeg: number): number {
  const bearing = (((180 + azimuthDeg) % 360) + 360) % 360
  return Math.round(bearing / 45) % 8
}

/** Minimum readings before comparing actual output with expected output. */
export const MIN_HOURS_FOR_PERFORMANCE = 72

/**
 * Expected solar output (kWh) for the hours of a month that have readings:
 * the month's typical daily yield x system size x days covered.
 */
export function expectedOutputKWh(
  estimate: SolarEstimate,
  systemKWp: number,
  month: number,
  hoursWithData: number,
): number {
  const m = estimate.months.find((x) => x.month === month)
  return m ? m.daily_kwh_per_kwp * systemKWp * (hoursWithData / 24) : NaN
}
