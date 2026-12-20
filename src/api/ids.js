import { LISTINGS } from '../data/mockData.js'

// Account identity survives a name or email change. Only the server can mark a
// seeded development property as the owner of a legacy address and illustration.
const legacy = new Map(LISTINGS.map((listing) => [listing.id, listing]))
export const appUserId = (user) => `db-${user.id}`
export const appLandlordId = appUserId
export const demoListingOf = (listing) => legacy.get(listing.legacySlug) ?? null
export const appListingId = (listing) => demoListingOf(listing)?.id ?? `db-${listing.id}`
