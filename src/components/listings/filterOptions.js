// Choices shared by the Browse Rooms page and the public "More filters" panel.

export const WITHIN_OPTIONS = ['0.5', '1', '2', '5']

export const STAY_OPTIONS = {
  female: { label: 'Open to women', allows: ['any', 'female'] },
  male: { label: 'Open to men', allows: ['any', 'male'] },
}

// The amenity chips in the panel, grouped. Together they are every amenity in AMENITIES.
export const AMENITY_GROUPS = [
  ['Connectivity', ['Wi-Fi']],
  ['Comfort', ['Aircon', 'Private CR']],
  ['Common areas', ['Laundry', 'Study Area', 'Kitchen']],
  ['Safety & access', ['CCTV', 'Parking']],
]

// How many filters the "More filters" panel has switched on in the address (each amenity counts).
export function activeFilterCount(params) {
  let count = 0
  if (params.get('min')) count += 1
  if (params.get('max')) count += 1
  if (WITHIN_OPTIONS.includes(params.get('within'))) count += 1
  if (params.get('from') === 'center' || params.get('from') === 'me') count += 1
  if (STAY_OPTIONS[params.get('stay')]) count += 1
  count += params.get('amenities')?.split(',').filter(Boolean).length ?? 0
  if (params.get('available') === '1') count += 1
  return count
}
