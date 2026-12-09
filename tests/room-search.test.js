import assert from 'node:assert/strict'
import test from 'node:test'
import { listingRoomPath, matchListingRooms } from '../src/data/rooms.js'

const mixedHouse = {
  id: 'baybay',
  price: 2500,
  availableRooms: 2,
  roomOptions: [
    { id: 1, type: 'Single Room', rent: 2500, freeSlots: 0 },
    { id: 2, type: 'Single Room', rent: 3600, freeSlots: 1 },
    { id: 3, type: 'Dormitory', rent: 2800, freeSlots: 2 },
  ],
}

test('budget, room type and availability must match one room', () => {
  assert.equal(matchListingRooms(mixedHouse, { max: 3000, roomType: 'Single Room', availableOnly: true }), null)
  const result = matchListingRooms(mixedHouse, { max: 3000, roomType: 'Dormitory', availableOnly: true })
  assert.equal(result.searchRoom.id, 3)
  assert.equal(result.searchRoom.rent, 2800)
  assert.equal(result.matchingOpenRooms, 1)
  assert.equal(listingRoomPath('/rooms/baybay', result.searchRoom), '/rooms/baybay?room=3')
})

test('the cheapest matching room respects a minimum rent and a full room is shown only when availability filtering is off', () => {
  const available = matchListingRooms(mixedHouse, { min: 3000, roomType: 'Single Room' })
  assert.equal(available.searchRoom.id, 2)
  const full = matchListingRooms(mixedHouse, { max: 3000, roomType: 'Single Room' })
  assert.equal(full.searchRoom.id, 1)
  assert.equal(full.matchingOpenRooms, 0)
  assert.equal(listingRoomPath('/rooms/baybay', full.searchRoom), '/rooms/baybay')
})

test('the offline demo uses the same room model and defaults to a room with a bed', () => {
  const result = matchListingRooms({
    id: 'demo',
    rooms: [
      { id: 'old', type: 'Single Room', rent: 2200, isOpen: false, capacity: 1, slotsTaken: 0 },
      { id: 'open', type: 'Double Sharing', rent: 3000, isOpen: true, capacity: 2, slotsTaken: 1 },
    ],
  }, {})
  assert.equal(result.searchRoom.id, 'open')
  assert.equal(result.searchRoom.freeSlots, 1)
})
