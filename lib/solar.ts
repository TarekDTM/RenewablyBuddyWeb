import type { SolarEstimate, TariffScheme } from '../network/types'

// Fallback sizing assumptions, used only when the site's location (and so
// its PVGIS estimate) is unknown, and shown to the user when they are.
export const PEAK_SUN_HOURS = 5.5
// Share of panel rating that reaches the loads after heat, inverter,
// wiring and dust losses.
export const PERFORMANCE_RATIO = 0.75
/** kWh a day per kWp under the fallback assumptions. */
export const FALLBACK_DAILY_KWH_PER_KWP = PEAK_SUN_HOURS * PERFORMANCE_RATIO
export const DAYS_PER_MONTH = 30

/** True when the scheme has rates the bill can be priced with. */
export function schemeHasRates(scheme: TariffScheme): boolean {
  return scheme.tiers.length > 0 || (scheme.groups?.length ?? 0) > 0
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
