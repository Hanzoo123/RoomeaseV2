import { freeSlotsOf, heldBeds } from '../../data/rooms'

export const INVENTORY_PAGE_SIZE = 5

export function roomStatus(room) {
  if (!room.isOpen) return 'closed'
  return freeSlotsOf(room) > 0 ? 'available' : 'full'
}

export function roomHolds(reservations, listingId, roomId) {
  const reserved = reservations.filter((request) => request.status === 'Approved' &&
    request.listingId === listingId && request.roomId === roomId && request.stayStatus === 'reserved').length
  return { reserved, held: heldBeds(reservations, listingId, roomId) }
}

export function heldBedErrors(rooms, reservations, listingId) {
  const errors = {}
  rooms.forEach((room, index) => {
    if (!room.id) return
    const { held } = roomHolds(reservations, listingId, room.id)
    if (Number(room.slotsTaken) < held) {
      errors[`rooms.${index}.slotsTaken`] = `Include all ${held} reserved or moved-in beds. Manage departures in the room editor.`
    }
  })
  return errors
}
