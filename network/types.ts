// Shapes of the Renewable Buddy API responses.
// Decimal columns (money, rates, kWh limits) arrive as strings so no
// precision is lost; parse them with Number() only for display or math.

export type Decimal = string

export interface User {
  id: number
  created_at: string
  name: string
  email: string
  activated: boolean
  /** A read-only account (the public demo): the API refuses every change. */
  read_only?: boolean
  version: number
}

export type SiteType = 'residential' | 'farm'

export interface Project {
  id: number
  user_id: number
  title: string
  site_type: SiteType
  monthly_bill: Decimal
  tariff_scheme_id: number | null
  flat_electricity_rate: Decimal | null
  latitude: number | null
  longitude: number | null
  daily_load_kwh: Decimal | null
  /** Installed solar capacity, if the site already has panels. */
  system_kwp: Decimal | null
  created_at: string
  updated_at: string
  version: number
}

export interface ProjectInput {
  title?: string
  site_type?: SiteType
  monthly_bill?: Decimal | number
  tariff_scheme_id?: number | null
  flat_electricity_rate?: Decimal | number | null
  latitude?: number | null
  longitude?: number | null
  daily_load_kwh?: Decimal | number | null
  system_kwp?: Decimal | number | null
  version?: number
}

/** Expected output of a 1 kWp system at a location (PVGIS, typical year). */
export interface SolarEstimate {
  latitude: number
  longitude: number
  source: string
  /** Panel tilt from horizontal. */
  slope_deg: number
  /** PVGIS aspect: 0 = facing south, 90 = west, -90 = east. */
  azimuth_deg: number
  system_loss_pct: number
  annual_kwh_per_kwp: number
  /** Year-round average, after system losses. */
  daily_kwh_per_kwp: number
  peak_sun_hours: number
  months: {
    month: number // 1 = January
    daily_kwh_per_kwp: number
    monthly_kwh_per_kwp: number
    irradiation_kwh_m2_day: number
    year_to_year_std_dev_kwh: number
  }[]
}

export interface TariffTier {
  tier_no: number
  from_kwh: Decimal
  to_kwh: Decimal | null
  rate_per_kwh: Decimal
}

/**
 * A consumption group of a grouped tariff (Egypt's since 2024): the month's
 * total kWh picks the group, and the whole month is priced with that group's
 * progressive tiers, starting from 0, plus its monthly fee.
 */
export interface TariffGroup {
  group_no: number
  from_kwh: Decimal
  to_kwh: Decimal | null
  monthly_fee: Decimal
  tiers: TariffTier[]
}

/** POST /tariff-quote: months priced, and bills turned back into kWh, by the API. */
export interface TariffQuote {
  currency: string
  quotes: { kwh: Decimal; cost: Decimal; group: number | null; zero_fee: boolean }[]
  bills: { bill: Decimal; kwh: Decimal | null }[]
}

export interface TariffScheme {
  id: number
  title: string
  currency: string
  effective_from: string
  /** Where the rates come from, e.g. the regulator's page. */
  source?: string
  /** Duty added to every kWh on top of the energy rate. */
  stamp_per_kwh?: string
  /** What a month with no consumption costs, when the scheme has such a fee. */
  zero_month_fee?: string | null
  created_at: string
  version: number
  /** Progressive tiers; empty when the scheme uses groups. */
  tiers: TariffTier[]
  groups?: TariffGroup[]
}

export interface Device {
  id: number
  project_id: number
  device_uid: string
  name: string | null
  is_active: boolean
  last_seen_at: string | null
  created_at: string
  /** The battery's usable capacity as the inverter last reported it; null until it does. */
  battery_capacity_kwh: number | null
  battery_capacity_reported_at: string | null
}

export interface TelemetryPoint {
  bucket: string
  pv_watts: number | null
  max_pv_watts: number | null
  load_watts: number | null
  grid_watts: number | null
  battery_soc_pct: number | null
  min_battery_soc_pct: number | null
  samples: number
}

export interface LatestReading {
  device_id: number
  device_name: string | null
  recorded_at: string
  pv_power_watts: number | null
  battery_soc_pct: number | null
  battery_voltage_v: number | null
  /** The capacity the inverter reported, and the charge times it. */
  battery_capacity_kwh?: number | null
  battery_stored_kwh: number | null
  load_power_watts: number | null
  grid_power_watts: number | null
  /** From the monitoring board. */
  panel_temp_c: number | null
  irradiance_wm2: number | null
  strings?: { index: number; voltage_v: number; current_a: number }[]
}

export type HealthStatus = 'good' | 'watch' | 'problem' | 'not_enough_data'

export interface HealthFinding {
  severity: 'problem' | 'watch' | 'info'
  code: string
  title: string
  detail: string
  /** The figures in the text, so the web app can word it in the page's language. */
  params?: Record<string, unknown>
}

export interface HealthStringReport {
  device_id: number
  device_name?: string
  index: number
  voltage_v: number
  current_a: number
  relative_voltage: number
  relative_current: number
  status: 'ok' | 'weak' | 'shaded' | 'low_voltage' | 'dead'
  weak_hours?: number[]
}

/** Panel health check over recent days (GET /projects/:id/health). */
export interface HealthReport {
  status: HealthStatus
  from: string
  to: string
  timezone: string
  system_kwp: number | null
  performance: {
    basis: 'irradiance_sensor' | 'typical_year'
    ratio: number
    measured: 'dc' | 'ac'
    actual_kwh: number
    expected_kwh: number
    bright_hours?: number
    full_days?: number
    good_from: number
    watch_from: number
  } | null
  temperature: { max_c: number; heat_loss_pct: number } | null
  inverter: { efficiency: number } | null
  strings: HealthStringReport[]
  days: { date: string; ratio: number | null; energy_kwh: number | null; irradiation_kwh_m2: number | null }[]
  findings: HealthFinding[]
}

export interface MonthlySavings {
  month: string
  hours_with_data: number
  pv_kwh: number | null
  load_kwh: number | null
  grid_import_kwh: number | null
  grid_export_kwh: number | null
  cost_without_solar: Decimal | null
  cost_with_solar: Decimal | null
  savings: Decimal | null
}

export interface SavingsReport {
  currency: string
  tariff: { type?: 'tiered' | 'grouped' | 'flat'; scheme_id?: number; title?: string; rate?: Decimal }
  timezone: string
  months: MonthlySavings[]
  total: MonthlySavings
  warning?: string
}

export interface PageMetadata {
  current_page?: number
  page_size?: number
  first_page?: number
  last_page?: number
  total_records?: number
}
