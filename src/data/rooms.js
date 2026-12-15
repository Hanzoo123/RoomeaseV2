import { ROOM_TYPES, SHARED_ROOM_TYPES } from './mockData.js'
import { MOVE_IN_COST_FIELDS } from './moveInCosts.js'

// A listing's rooms, each with its own type, rent and beds:
// { id, name, type, rent, capacity, slotsTaken, isOpen }.
// With the API they come from MySQL. The demo listings only have totals, so their rooms are
// made up from those (see roomsFromTotals), and saving a listing works the totals out again.

export const freeSlotsOf = (room) => (room.isOpen ? Math.max(0, room.capacity - room.slotsTaken) : 0)

// Only tracked approved stays reserve inventory. Older approvals have no bed hold.
export function heldBeds(reservations, listingId, roomId) {
  return reservations.filter((item) =>
    item.listingId === listingId && item.roomId === roomId && item.status === 'Approved' &&
    (item.stayStatus === 'reserved' || item.stayStatus === 'moved_in'),
  ).length
}

export function lowestAvailableRoom(rooms) {
  return rooms.reduce((lowest, room) => {
    const beds = room.freeSlots ?? freeSlotsOf(room)
    return beds > 0 && (!lowest || room.rent < lowest.rent) ? room : lowest
  }, null)
}

// Never substitute a different room for one selected in a link or by the boarder.
export function reservationRoom(rooms, requestedId) {
  if (!requestedId) return lowestAvailableRoom(rooms)
  return rooms.find((room) => String(room.id) === String(requestedId) && (room.freeSlots ?? freeSlotsOf(room)) > 0) ?? null
}

// A result is pinned to one room: price, type and availability must agree on that room.
export function matchListingRooms(listing, { min, max, roomType, availableOnly }) {
  const options = listing.roomOptions ?? listing.rooms ?? []
  const matching = options
    .map((room) => ({ ...room, freeSlots: room.freeSlots ?? freeSlotsOf(room) }))
    .filter((room) => (
      (!min || room.rent >= Number(min)) &&
      (!max || room.rent <= Number(max)) &&
      (!roomType || room.type === roomType) &&
      (!availableOnly || room.freeSlots > 0)
    ))
  const open = matching.filter((room) => room.freeSlots > 0)
  const filtered = Boolean(min || max || roomType || availableOnly)
  if (filtered && !matching.length) return null

  // Prefer a bookable match even when an unavailable room is cheaper.
  const candidates = open.length ? open : matching
  const searchRoom = candidates.toSorted((a, b) => a.rent - b.rent || b.freeSlots - a.freeSlots)[0] ?? null
  return { ...listing, searchRoom, matchingOpenRooms: open.length }
}

export function previewRent(listing) {
  return listing.searchRoom?.rent ?? (listing.totalRooms ? listing.price : null)
}

export function roomProfilePath(listingPath, roomId) {
  return `${listingPath}/${encodeURIComponent(roomId)}`
}

export function listingRoomPath(path, room) {
  // Full matches must also open the advertised room, never a different open one.
  return room?.id != null ? `${path}?room=${encodeURIComponent(room.id)}` : path
}

export function openBedsLabel(freeSlots) {
  return freeSlots === 0 ? 'No open beds' : `${freeSlots} open ${freeSlots === 1 ? 'bed' : 'beds'}`
}

// The listing-level numbers the cards, filters and dashboards use.
export function summarizeRooms(rooms) {
  const rents = rooms.map((room) => room.rent)
  const typeCounts = new Map()
  for (const room of rooms) typeCounts.set(room.type, (typeCounts.get(room.type) ?? 0) + 1)
  const roomTypes = [...typeCounts.entries()].sort((a, b) => b[1] - a[1]).map(([type]) => type)
  return {
    price: rents.length ? Math.min(...rents) : 0,
    priceMax: rents.length ? Math.max(...rents) : 0,
    roomType: roomTypes[0] ?? 'Single Room',
    roomTypes,
    totalRooms: rooms.length,
    availableRooms: rooms.filter((room) => freeSlotsOf(room) > 0).length,
    availableSlots: rooms.reduce((sum, room) => sum + freeSlotsOf(room), 0),
  }
}

// Rooms for a demo listing saved before listings had rooms: "Room 1"…"Room N" of its room
// type and rent, with its open slots spread over its available rooms.
export function roomsFromTotals(listing) {
  const total = Math.max(1, listing.totalRooms ?? 1)
  const available = Math.min(total, listing.availableRooms ?? 0)
  const slots = Math.max(available, listing.availableSlots ?? 0)
  const shared = SHARED_ROOM_TYPES.includes(listing.roomType)
  const capacity = shared ? Math.max(2, Math.ceil(slots / Math.max(1, available))) : 1
  let slotsLeft = slots
  return Array.from({ length: total }, (_, index) => {
    const free = index < available ? Math.min(capacity, Math.max(1, slotsLeft - (available - index - 1))) : 0
    slotsLeft -= free
    return {
      id: `${listing.id}-r${index + 1}`,
      name: `Room ${index + 1}`,
      type: listing.roomType ?? 'Single Room',
      rent: listing.price ?? 0,
      capacity,
      slotsTaken: capacity - free,
      isOpen: true,
    }
  })
}

// ---------- The listing form's rooms (see pages/landlord/RoomsEditor) ----------

export const MAX_ROOMS = 50
// Beds a new room of each type starts with.
export const TYPE_BEDS = { 'Single Room': 1, 'Private Room': 1, 'Double Sharing': 2, 'Bed Spacer': 4, Dormitory: 6 }

let nextKey = 0
// A room as the form edits it: numbers are kept as typed (strings) until saving.
export function formRoom(room = {}) {
  nextKey += 1
  return {
    key: `room-${nextKey}`,
    id: room.id,
    photos: room.photos,
    name: room.name ?? '',
    description: room.description ?? '',
    type: room.type ?? ROOM_TYPES[0],
    rent: room.rent ? String(room.rent) : '',
    moveInCosts: Object.fromEntries(MOVE_IN_COST_FIELDS.map(({ key }) => [key, String(room.moveInCosts?.[key] ?? '')])),
    capacity: String(room.capacity ?? TYPE_BEDS[room.type ?? ROOM_TYPES[0]] ?? 1),
    slotsTaken: String(room.slotsTaken ?? 0),
    isOpen: room.isOpen ?? true,
    activeRequests: room.activeRequests ?? 0,
  }
}

const moveInAmount = (room, key) => {
  const value = String(room.moveInCosts?.[key] ?? '').trim()
  if (!value) return null
  return /^\d{1,6}(?:\.\d{0,2})?$/.test(value) ? Number(value) : NaN
}

// The API stores whole pesos. Check the entire input before removing currency
// formatting, so a pasted decimal or a second number cannot change the rent.
function monthlyRent(value) {
  const match = /^(?:₱\s*)?(\d+|\d{1,3}(?:,\d{3})+)(?:\.0{1,2})?$/.exec(String(value).trim())
  return match ? Number(match[1].replaceAll(',', '')) : NaN
}

const bedCount = (value) => /^\d+$/.test(String(value).trim()) ? Number(value) : NaN

export const roomValues = (room) => ({
  id: room.id,
  photos: room.photos,
  name: room.name.trim(),
  description: room.description?.trim() ?? '',
  type: room.type,
  rent: monthlyRent(room.rent),
  moveInCosts: Object.fromEntries(MOVE_IN_COST_FIELDS.map(({ key }) => [key, moveInAmount(room, key)])),
  capacity: bedCount(room.capacity),
  slotsTaken: bedCount(room.slotsTaken || 0),
  isOpen: room.isOpen,
})

// The same checks as the API, keyed like its answer: "rooms.2.rent".
export function roomErrors(rooms, otherRooms = []) {
  const errors = {}
  if (rooms.length === 0) errors.rooms = 'Add at least one room.'
  if (rooms.length + otherRooms.length > MAX_ROOMS) errors.rooms = `A listing can have up to ${MAX_ROOMS} rooms.`
  const names = new Set(otherRooms.map((room) => room.name.trim().toLowerCase()))
  rooms.forEach((room, index) => {
    const key = (field) => `rooms.${index}.${field}`
    const name = room.name.trim().toLowerCase()
    if (!name) errors[key('name')] = 'Name the room, e.g. Room 1.'
    else if (name.length > 60) errors[key('name')] = 'Keep it under 60 characters.'
    else if (names.has(name)) errors[key('name')] = 'Two rooms can’t have the same name.'
    names.add(name)
    const { rent, capacity, slotsTaken, moveInCosts } = roomValues(room)
    if (!(rent >= 100 && rent <= 100000)) errors[key('rent')] = 'Enter one amount in whole pesos, from ₱100 to ₱100,000.'
    for (const { key: cost } of MOVE_IN_COST_FIELDS) {
      if (Number.isNaN(moveInCosts[cost])) errors[key(`moveInCosts.${cost}`)] = 'Enter ₱0 to ₱999,999.99, or leave blank if unknown.'
    }
    if (!(capacity >= 1 && capacity <= 100)) errors[key('capacity')] = 'Enter a whole number from 1 to 100.'
    if (!Number.isInteger(slotsTaken)) errors[key('slotsTaken')] = 'Enter a whole number of beds taken.'
    else if (slotsTaken > capacity) errors[key('slotsTaken')] = 'More than the beds.'
  })
  return errors
}
