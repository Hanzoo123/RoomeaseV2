export const reservationAnchor = (reservationId) => `reservation-${reservationId}`
export const reservationLink = (reservationId) => `/boarder/reservations#${reservationAnchor(reservationId)}`

export function moveInMessage(reservation) {
  const room = reservation.roomName ? ` for ${reservation.roomName}` : ''
  return `Hi, my reservation request${room} was approved. Can we confirm my move-in date and what I should bring?`
}
