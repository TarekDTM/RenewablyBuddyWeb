import type { Appliance, SelectedLoad } from './types'

// Typical figures to start from. Names and categories shown on screen come
// from the dictionary (appliances.names / appliances.categories) by id; `name`
// is the English fallback.
// Real appliances vary a lot, so every value
// stays editable in the calculator. Fridges, freezers and ACs cycle on and
// off, so their hours are the time the compressor actually runs.
export const APPLIANCES: Appliance[] = [
  { id: 'fridge', name: 'Refrigerator', category: 'kitchen', watts: 150, hours: 10 },
  { id: 'freezer', name: 'Chest freezer', category: 'kitchen', watts: 100, hours: 10 },
  { id: 'microwave', name: 'Microwave', category: 'kitchen', watts: 1200, hours: 0.25 },
  { id: 'kettle', name: 'Electric kettle', category: 'kitchen', watts: 2000, hours: 0.25 },
  { id: 'oven', name: 'Electric oven', category: 'kitchen', watts: 2400, hours: 0.5 },
  { id: 'dishwasher', name: 'Dishwasher', category: 'kitchen', watts: 1500, hours: 1 },

  { id: 'ac-15', name: 'Air conditioner 1.5 HP', category: 'climate', watts: 1100, hours: 8 },
  { id: 'ac-225', name: 'Air conditioner 2.25 HP', category: 'climate', watts: 1700, hours: 8 },
  { id: 'fan', name: 'Ceiling fan', category: 'climate', watts: 75, hours: 10 },
  { id: 'water-heater', name: 'Electric water heater', category: 'climate', watts: 2000, hours: 2 },
  { id: 'heater', name: 'Space heater', category: 'climate', watts: 1500, hours: 2 },

  { id: 'washer', name: 'Washing machine', category: 'laundry', watts: 500, hours: 1 },
  { id: 'dryer', name: 'Clothes dryer', category: 'laundry', watts: 2500, hours: 0.5 },
  { id: 'iron', name: 'Clothes iron', category: 'laundry', watts: 1100, hours: 0.25 },

  { id: 'led', name: 'LED bulb', category: 'lighting', watts: 10, hours: 6 },
  { id: 'tube', name: 'Fluorescent tube', category: 'lighting', watts: 36, hours: 6 },
  { id: 'flood', name: 'Outdoor flood light', category: 'lighting', watts: 50, hours: 10 },

  { id: 'tv', name: 'Television', category: 'office', watts: 100, hours: 5 },
  { id: 'laptop', name: 'Laptop', category: 'office', watts: 60, hours: 6 },
  { id: 'desktop', name: 'Desktop computer', category: 'office', watts: 200, hours: 4 },
  { id: 'router', name: 'Wi-Fi router', category: 'office', watts: 10, hours: 24 },
  { id: 'charger', name: 'Phone charger', category: 'office', watts: 10, hours: 3 },

  { id: 'pump-1hp', name: 'Water pump 1 HP', category: 'farm', watts: 750, hours: 4 },
  { id: 'pump-3hp', name: 'Irrigation pump 3 HP', category: 'farm', watts: 2200, hours: 5 },
  { id: 'milking', name: 'Milking machine', category: 'farm', watts: 1500, hours: 2 },
  { id: 'heat-lamp', name: 'Poultry heat lamp', category: 'farm', watts: 250, hours: 12 },
  { id: 'cold-room', name: 'Cold room', category: 'farm', watts: 3000, hours: 12 },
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
