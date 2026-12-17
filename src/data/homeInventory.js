import { ROOM_TYPES } from './mockData.js'
import { freeSlotsOf, matchListingRooms } from './rooms.js'

// One result per house, with the same open room and order as a rating-sorted search.
export function homeInventory(listings, ratingOf) {
  const rents = new Map()
  const areas = new Map()
  const open = []
  for (const listing of listings) {
    const house = matchListingRooms(listing, { availableOnly: true })
    if (!house) continue
    open.push(house)
    if (house.area) {
      const area = areas.get(house.area) ?? { name: house.area, count: 0, rent: Infinity }
      area.count++
      area.rent = Math.min(area.rent, house.searchRoom.rent)
      areas.set(house.area, area)
    }
    // A house may have several types, each with a different starting rent.
    for (const room of listing.roomOptions ?? listing.rooms ?? []) {
      if ((room.freeSlots ?? freeSlotsOf(room)) > 0) {
        rents.set(room.type, Math.min(rents.get(room.type) ?? Infinity, room.rent))
      }
    }
  }
  open.sort((a, b) => ratingOf(b.id).average - ratingOf(a.id).average)
  const types = ROOM_TYPES.filter((name) => rents.has(name)).map((name) => ({ name, rent: rents.get(name) }))
  return { open, types, areas: [...areas.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)) }
}
