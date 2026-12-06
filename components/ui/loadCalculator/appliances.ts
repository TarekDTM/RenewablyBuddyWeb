import type { Appliance, SelectedLoad } from './types'

// Typical figures to start from. Real appliances vary a lot, so every value
// stays editable in the calculator. Fridges, freezers and ACs cycle on and
// off, so their hours are the time the compressor actually runs.
export const APPLIANCES: Appliance[] = [
  { id: 'fridge', name: 'Refrigerator', category: 'Kitchen', watts: 150, hours: 10 },
  { id: 'freezer', name: 'Chest freezer', category: 'Kitchen', watts: 100, hours: 10 },
  { id: 'microwave', name: 'Microwave', category: 'Kitchen', watts: 1200, hours: 0.25 },
  { id: 'kettle', name: 'Electric kettle', category: 'Kitchen', watts: 2000, hours: 0.25 },
  { id: 'oven', name: 'Electric oven', category: 'Kitchen', watts: 2400, hours: 0.5 },
  { id: 'dishwasher', name: 'Dishwasher', category: 'Kitchen', watts: 1500, hours: 1 },

  { id: 'ac-15', name: 'Air conditioner 1.5 HP', category: 'Cooling & heating', watts: 1100, hours: 8 },
  { id: 'ac-225', name: 'Air conditioner 2.25 HP', category: 'Cooling & heating', watts: 1700, hours: 8 },
  { id: 'fan', name: 'Ceiling fan', category: 'Cooling & heating', watts: 75, hours: 10 },
  { id: 'water-heater', name: 'Electric water heater', category: 'Cooling & heating', watts: 2000, hours: 2 },
  { id: 'heater', name: 'Space heater', category: 'Cooling & heating', watts: 1500, hours: 2 },

  { id: 'washer', name: 'Washing machine', category: 'Laundry', watts: 500, hours: 1 },
  { id: 'dryer', name: 'Clothes dryer', category: 'Laundry', watts: 2500, hours: 0.5 },
  { id: 'iron', name: 'Clothes iron', category: 'Laundry', watts: 1100, hours: 0.25 },

  { id: 'led', name: 'LED bulb', category: 'Lighting', watts: 10, hours: 6 },
  { id: 'tube', name: 'Fluorescent tube', category: 'Lighting', watts: 36, hours: 6 },
  { id: 'flood', name: 'Outdoor flood light', category: 'Lighting', watts: 50, hours: 10 },

  { id: 'tv', name: 'Television', category: 'Home & office', watts: 100, hours: 5 },
  { id: 'laptop', name: 'Laptop', category: 'Home & office', watts: 60, hours: 6 },
  { id: 'desktop', name: 'Desktop computer', category: 'Home & office', watts: 200, hours: 4 },
  { id: 'router', name: 'Wi-Fi router', category: 'Home & office', watts: 10, hours: 24 },
  { id: 'charger', name: 'Phone charger', category: 'Home & office', watts: 10, hours: 3 },

  { id: 'pump-1hp', name: 'Water pump 1 HP', category: 'Farm & water', watts: 750, hours: 4 },
  { id: 'pump-3hp', name: 'Irrigation pump 3 HP', category: 'Farm & water', watts: 2200, hours: 5 },
  { id: 'milking', name: 'Milking machine', category: 'Farm & water', watts: 1500, hours: 2 },
  { id: 'heat-lamp', name: 'Poultry heat lamp', category: 'Farm & water', watts: 250, hours: 12 },
  { id: 'cold-room', name: 'Cold room', category: 'Farm & water', watts: 3000, hours: 12 },
]

export const CATEGORIES = Array.from(new Set(APPLIANCES.map((a) => a.category)))

/** kWh used per day by the selected loads. */
export function dailyKWh(loads: SelectedLoad[]): number {
  return loads.reduce((sum, l) => sum + (l.count * l.watts * l.hours) / 1000, 0)
}

/** Watts drawn if every selected appliance ran at once. */
export function peakWatts(loads: SelectedLoad[]): number {
  return loads.reduce((sum, l) => sum + l.count * l.watts, 0)
}
