import type { Project, SolarEstimate, TariffScheme } from '../network/types'

// Fallback sizing assumptions, used only when the site's location (and so
// its PVGIS estimate) is unknown, and shown to the user when they are.
export const PEAK_SUN_HOURS = 5.5
// Share of panel rating that reaches the loads after heat, inverter,
// wiring and dust losses.
export const PERFORMANCE_RATIO = 0.75
/** kWh a day per kWp under the fallback assumptions. */
export const FALLBACK_DAILY_KWH_PER_KWP = PEAK_SUN_HOURS * PERFORMANCE_RATIO
export const DAYS_PER_MONTH = 30

/** Cost of `kwh` in one month under progressive tiers (same rule as the API). */
export function tieredCost(scheme: TariffScheme, kwh: number): number {
  let total = 0
  for (const tier of scheme.tiers) {
    const from = Number(tier.from_kwh)
    if (kwh <= from) continue
    const to = tier.to_kwh === null ? Infinity : Number(tier.to_kwh)
    total += (Math.min(kwh, to) - from) * Number(tier.rate_per_kwh)
  }
  return total
}

/**
 * Monthly kWh that would produce `bill` under the project's tariff, or null
 * when the tariff is unknown. Inverts the progressive tier formula band by
 * band.
 */
export function monthlyKWhFromBill(
  bill: number,
  project: Pick<Project, 'flat_electricity_rate' | 'tariff_scheme_id'>,
  scheme?: TariffScheme,
): number | null {
  if (!(bill > 0)) return bill === 0 ? 0 : null
  if (project.tariff_scheme_id !== null && scheme && scheme.tiers.length > 0) {
    let spent = 0
    for (const tier of scheme.tiers) {
      const from = Number(tier.from_kwh)
      const to = tier.to_kwh === null ? Infinity : Number(tier.to_kwh)
      const rate = Number(tier.rate_per_kwh)
      const bandCost = (to - from) * rate
      if (spent + bandCost >= bill) {
        return rate > 0 ? from + (bill - spent) / rate : from
      }
      spent += bandCost
    }
    return null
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

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December']

/** "4.2 kWh in December to 5.4 kWh in August": the range across the year. */
export function yieldRange(estimate: SolarEstimate): { low: string; high: string } {
  const sorted = [...estimate.months].sort((a, b) => a.daily_kwh_per_kwp - b.daily_kwh_per_kwp)
  const low = sorted[0]
  const high = sorted[sorted.length - 1]
  return {
    low: `${formatNumber(low.daily_kwh_per_kwp, 2)} in ${MONTH_NAMES[low.month - 1]}`,
    high: `${formatNumber(high.daily_kwh_per_kwp, 2)} in ${MONTH_NAMES[high.month - 1]}`,
  }
}

/** Compass direction for PVGIS's aspect (0 = south, 90 = west, -90 = east). */
export function facing(azimuthDeg: number): string {
  const bearing = (((180 + azimuthDeg) % 360) + 360) % 360
  const names = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
  return names[Math.round(bearing / 45) % 8]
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

export function formatNumber(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return value.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: 0 })
}

export function formatMoney(value: string | number | null | undefined, currency: string): string {
  if (value === null || value === undefined || value === '') return '—'
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  return `${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`
}
