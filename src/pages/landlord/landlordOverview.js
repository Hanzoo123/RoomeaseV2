import { freeSlotsOf } from '../../data/rooms.js'
export { requestSeries } from '../../components/charts/analytics.js'

// Empty beds in a closed room count toward capacity, but cannot be booked.
export function bedCounts(rooms) {
  const total = rooms.reduce((sum, room) => sum + room.capacity, 0)
  const taken = rooms.reduce((sum, room) => sum + room.slotsTaken, 0)
  const open = rooms.reduce((sum, room) => sum + freeSlotsOf(room), 0)
  return { total, taken, open, closed: total - taken - open, percent: total ? Math.round(100 * taken / total) : 0 }
}

// RoomEase records rent on the request, but does not record payments.
// Older approvals without a tracked hold or move-in are not current stays.
export function trackedRent(requests) {
  return requests.filter((request) => request.status === 'Approved' &&
    ['reserved', 'moved_in'].includes(request.stayStatus) && Number.isFinite(request.rent))
}
