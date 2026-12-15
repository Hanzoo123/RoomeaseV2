const propertyCalendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' })
export const manilaDate = (instant = Date.now()) => propertyCalendar.format(instant)

// Match the server’s calendar-year limit, including Feb 29 rolling over to Mar 1.
export function latestMoveIn(today = manilaDate()) {
  const date = new Date(today + 'T00:00:00Z')
  date.setUTCFullYear(date.getUTCFullYear() + 1)
  return date.toISOString().slice(0, 10)
}

// Compare canonical local dates, including the inclusive endpoints used by the API.
export function moveInError(moveIn, today = manilaDate()) {
  const date = new Date(moveIn + 'T00:00:00Z')
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== moveIn) return 'Choose your preferred move-in date.'
  if (moveIn < today) return 'The move-in date can’t be in the past.'
  if (moveIn > latestMoveIn(today)) return 'Choose a date within the next year.'
  return ''
}

export const reservationAnchor = (reservationId) => `reservation-${reservationId}`
export const reservationLink = (reservationId) => `/boarder/reservations#${reservationAnchor(reservationId)}`

// Only approvals from before explicit bed holds use the legacy 30-day window.
export function isCurrentStay(item, now = Date.now()) {
  if (item.status !== 'Approved' || item.stayStatus === 'moved_out') return false
  return item.stayStatus === 'moved_in' || item.stayStatus === 'reserved' || !item.moveIn || item.moveIn >= manilaDate(now - 30 * 86400000)
}

export function activeReservationFor(reservations, listingId, now = Date.now()) {
  const atProperty = reservations.filter((item) => item.listingId === listingId)
  const resident = atProperty.find((item) => item.status === 'Approved' && item.stayStatus === 'moved_in')
  if (resident) return resident
  return atProperty.find((item) => item.status === 'Pending' || isCurrentStay(item, now))
}

export function hasStayed(reservations, boarderId, listingId) {
  return Boolean(boarderId) && reservations.some((item) =>
    item.boarderId === boarderId && item.listingId === listingId && item.status === 'Approved' &&
    ['moved_in', 'moved_out'].includes(item.stayStatus))
}

export function awaitingMoveIn(reservation) {
  return reservation?.status === 'Approved' && !['moved_in', 'moved_out'].includes(reservation.stayStatus)
}

export function moveInMessage(reservation) {
  if (!awaitingMoveIn(reservation)) return undefined
  const room = reservation.roomName ? ` for ${reservation.roomName}` : ''
  return `Hi, my reservation request${room} was approved. Can we confirm my move-in date and what I should bring?`
}
