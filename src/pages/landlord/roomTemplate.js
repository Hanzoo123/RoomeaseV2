import { formRoom } from '../../data/rooms'

function nextName(rooms) {
  const taken = new Set(rooms.map((room) => room.name.trim().toLowerCase()))
  let number = rooms.length + 1
  while (taken.has(`room ${number}`)) number += 1
  return `Room ${number}`
}

// Keep pricing and capacity. Occupants, booking history, IDs and photos belong to the original room.
export function roomTemplate(rooms, source) {
  return formRoom({
    name: nextName(rooms),
    type: source?.type,
    capacity: source?.capacity,
    rent: source?.rent,
    moveInCosts: source?.moveInCosts,
    isOpen: source?.isOpen,
  })
}
