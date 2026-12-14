import { freeSlotsOf } from './rooms.js'
import { moveInTotal } from './moveInCosts.js'

export const ROOM_COMPARE_LIMIT = 3

export function directoryRooms(rooms, { type, openOnly, order, matchId }) {
  const filtered = rooms.filter((room) => (!type || room.type === type) && (!openOnly || freeSlotsOf(room) > 0))
  const moveIn = (room) => moveInTotal(room) ?? Infinity
  const matched = (room) => String(room.id) === matchId
  return filtered.sort((a, b) => {
    if (order === 'rent') return a.rent - b.rent
    if (order === 'move-in') return moveIn(a) - moveIn(b) || a.rent - b.rent
    if (order === 'beds') return freeSlotsOf(b) - freeSlotsOf(a) || a.rent - b.rent
    return Number(freeSlotsOf(b) > 0) - Number(freeSlotsOf(a) > 0) ||
      Number(matched(b)) - Number(matched(a)) || a.rent - b.rent
  })
}

// Only compare distinct rooms that still belong to this house after a refresh.
export function comparisonRooms(rooms, ids) {
  const byId = new Map(rooms.map((room) => [String(room.id), room]))
  return [...new Set(ids)].map((id) => byId.get(id)).filter(Boolean).slice(0, ROOM_COMPARE_LIMIT)
}
