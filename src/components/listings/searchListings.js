import { BAYBAY_CENTER, distanceKm, VSU_COORDS } from '../../data/mockData.js'
import { matchListingRooms } from '../../data/rooms.js'
import { STAY_OPTIONS, WITHIN_OPTIONS } from './filterOptions.js'

export const SORTS = {
  recommended: { label: 'Recommended', compare: () => 0 },
  nearest: { label: 'Nearest first', compare: (a, b, { distanceOf }) => distanceOf(a) - distanceOf(b) },
  rating: { label: 'Top rated', compare: (a, b, { ratingOf }) => ratingOf(b.id).average - ratingOf(a.id).average },
  'price-asc': { label: 'Price: low to high', compare: (a, b) => (a.searchRoom?.rent ?? a.price) - (b.searchRoom?.rent ?? b.price) },
  'price-desc': { label: 'Price: high to low', compare: (a, b) => (b.searchRoom?.rent ?? b.price) - (a.searchRoom?.rent ?? a.price) },
  availability: { label: 'Most rooms available', compare: (a, b) => b.matchingOpenRooms - a.matchingOpenRooms },
}

// Distances are measured from one of these points ("me" needs the visitor's location).
const ORIGINS = {
  vsu: { label: 'VSU', coords: VSU_COORDS },
  center: { label: 'the town center', coords: BAYBAY_CENTER },
  me: { label: 'you', coords: null },
}

function matches(listing, filters, distanceOf) {
  const query = filters.q.trim().toLowerCase()
  if (query && !`${listing.name} ${listing.area} ${listing.address ?? ''}`.toLowerCase().includes(query)) return false
  if (filters.location && listing.area !== filters.location) return false
  if (filters.amenities.some((amenity) => !listing.amenities.includes(amenity))) return false
  if (filters.stay && !STAY_OPTIONS[filters.stay].allows.includes(listing.genderPolicy)) return false
  if (filters.within && distanceOf(listing) > Number(filters.within)) return false
  return true
}

// The search preview and the results grid must choose the same room for each house.
export function searchListings(publicListings, params, position, ratingOf) {
  const filters = {
    q: params.get('q') ?? '',
    location: params.get('location') ?? '',
    min: params.get('min') ?? '',
    max: params.get('max') ?? '',
    roomType: params.get('roomType') ?? '',
    amenities: params.get('amenities')?.split(',').filter(Boolean) ?? [],
    availableOnly: params.get('available') === '1',
    stay: Object.hasOwn(STAY_OPTIONS, params.get('stay')) ? params.get('stay') : '',
    within: WITHIN_OPTIONS.includes(params.get('within')) ? params.get('within') : '',
    // "me" falls back to VSU until the browser shares a location (e.g. after a reload in a new tab).
    from: Object.hasOwn(ORIGINS, params.get('from')) && (params.get('from') !== 'me' || position) ? params.get('from') : 'vsu',
    sort: Object.hasOwn(SORTS, params.get('sort')) ? params.get('sort') : 'recommended',
  }
  const origin = filters.from === 'me' ? { ...ORIGINS.me, coords: position } : ORIGINS[filters.from]
  const distanceOf = (listing) => distanceKm(listing.coords, origin.coords)
  const results = publicListings
    .filter((listing) => matches(listing, filters, distanceOf))
    .map((listing) => matchListingRooms(listing, filters))
    .filter(Boolean)
    .sort((a, b) => SORTS[filters.sort].compare(a, b, { ratingOf, distanceOf }))
  return { filters, origin, distanceOf, results }
}

// Prioritize name matches, then bookable houses and higher ratings. Honor explicit sorts.
export function topSuggestions(results, filters, ratingOf) {
  if (filters.sort !== 'recommended') return results.slice(0, 6)
  const query = filters.q.trim().toLowerCase()
  const relevance = ({ name }) => {
    const index = name.toLowerCase().indexOf(query)
    return index === 0 ? 2 : index > 0 ? 1 : 0
  }
  const score = (listing) => (listing.rating ?? ratingOf(listing.id)).average
  return results.toSorted((a, b) =>
    relevance(b) - relevance(a) ||
    Number(b.matchingOpenRooms > 0) - Number(a.matchingOpenRooms > 0) ||
    score(b) - score(a),
  ).slice(0, 6)
}
