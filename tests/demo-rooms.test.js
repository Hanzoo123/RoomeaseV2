import test from 'node:test'
import assert from 'node:assert/strict'
import { LISTINGS, RESERVATIONS } from '../src/data/mockData.js'
import { freeSlotsOf, roomsFromTotals } from '../src/data/rooms.js'

test('pending demo requests target available rooms and reserved beds count toward occupancy', () => {
  const held = new Map()
  for (const request of RESERVATIONS) {
    if (request.status !== 'Pending' && request.stayStatus !== 'reserved') continue
    const listing = LISTINGS.find((item) => item.id === request.listingId)
    const room = (listing.rooms ?? roomsFromTotals(listing)).find((item) => item.id === request.roomId)
    assert.ok(room, request.id)
    assert.equal(room.type, request.roomType)
    assert.equal(room.name, request.roomName)
    assert.equal(room.rent, request.rent)
    if (request.status === 'Pending') {
      assert.ok(freeSlotsOf(room) > 0, request.id)
    } else {
      held.set(room.id, (held.get(room.id) ?? 0) + 1)
      assert.ok(room.slotsTaken >= held.get(room.id), request.id)
    }
  }
})
