import type { SolarEstimate } from '../../../network/types'

export type ApplianceCategory = 'kitchen' | 'climate' | 'laundry' | 'lighting' | 'office' | 'farm'

export interface Appliance {
  id: string
  name: string
  category: ApplianceCategory
  /** Typical power draw while running, in watts. */
  watts: number
  /** Typical hours of running per day (duty-cycled appliances use less than 24). */
  hours: number
}

export interface SelectedLoad {
  id: string
  name: string
  watts: number
  hours: number
  count: number
}

export interface LoadCalculatorProps {
  value: SelectedLoad[]
  onChange: (value: SelectedLoad[]) => void
  /** Local PVGIS yield for the site, when its location is known. */
  estimate?: SolarEstimate | null
}
