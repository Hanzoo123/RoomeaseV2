import { recommendRooms } from '../src/data/insights.js'
import { latestMoveIn } from '../src/data/reservations.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { formRoom, reservationRoom, listingRoomPath, matchListingRooms, roomValues } from '../src/data/rooms.js'
import { searchListings, topSuggestions } from '../src/components/listings/searchListings.js'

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
  assert.equal(listingRoomPath('/rooms/baybay', full.searchRoom), '/rooms/baybay?room=1')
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

test('editing a room preserves its description and supports older rooms without a note', () => {
  const room = { id: 7, name: 'Corner room', type: 'Single Room', rent: 3200, capacity: 1 }
  assert.equal(roomValues(formRoom({ ...room, description: 'Desk by the window.' })).description, 'Desk by the window.')
  assert.equal(roomValues(formRoom(room)).description, '')
})

test('suggestions and results use the same room when searching within filters', () => {
  const listing = { ...mixedHouse, name: 'Cedar House', area: 'Baybay', amenities: ['Wi-Fi'], genderPolicy: 'any' }
  const params = new URLSearchParams({ q: 'CEDAR', available: '1', amenities: 'Wi-Fi', max: '3000', stay: 'female' })
  const { filters, results } = searchListings([listing], params)
  assert.equal(topSuggestions(results, filters, () => ({ average: 0 }))[0].searchRoom.id, 3)
  params.set('roomType', 'Single Room')
  assert.deepEqual(searchListings([listing], params).results, [])
})

test('suggestions rank name matches first, respect explicit sorting and leave results intact', () => {
  const listings = [
    { name: 'Oak', address: 'Sun Street', rooms: [{ rent: 1000, freeSlots: 1 }] },
    { name: 'Sunrise', rooms: [{ rent: 2000, freeSlots: 1 }] },
    { name: 'Sunset', rooms: [{ rent: 1500, freeSlots: 0 }] },
  ]
  const ratingOf = () => ({ average: 4 })
  const params = new URLSearchParams({ q: 'sun' })
  const { results, filters } = searchListings(listings, params)
  assert.deepEqual(topSuggestions(results, filters, ratingOf).map((l) => l.name), ['Sunrise', 'Sunset', 'Oak'])
  assert.equal(results[0].name, 'Oak')
  params.set('sort', 'price-asc')
  const sorted = searchListings(listings, params)
  assert.equal(topSuggestions(sorted.results, sorted.filters, ratingOf)[0].name, 'Oak')
})

test('a budget with open and full matches shows an open room even without the availability toggle', () => {
  const house = matchListingRooms(mixedHouse, { roomType: 'Single Room', max: 4000 })
  assert.equal(house.searchRoom.id, 2)
  assert.equal(house.searchRoom.freeSlots, 1)
  assert.equal(reservationRoom(house.roomOptions, house.searchRoom.id).rent, 3600)
})

test('a requested room never falls back to a different bed after it closes or disappears', () => {
  const rooms = mixedHouse.roomOptions
  assert.equal(reservationRoom(rooms, '2').id, 2)
  assert.equal(reservationRoom(rooms, '1'), null)
  assert.equal(reservationRoom(rooms, 'missing'), null)
  assert.equal(reservationRoom(rooms, null).id, 3)
})

test('move-in requests are limited to one calendar year from the Manila date', () => {
  assert.equal(latestMoveIn('2026-12-13'), '2027-12-13')
  assert.equal(latestMoveIn('2028-02-29'), '2029-03-01')
})

test('search, map and recommendations advertise the same open bed and exclude a cheaper full room', () => {
  const house = {
    id: 'cedar', name: 'Cedar', coords: [10.7, 124.8], price: 2000, roomOptions: [
      { id: 'full', rent: 2000, freeSlots: 0 },
      { id: 'west/3', rent: 3000, freeSlots: 1 },
    ],
  }
  const picks = recommendRooms({
    listings: [house], favorites: [house.id], reservations: [], recentlyViewed: [], ratingOf: () => ({ count: 0 }),
  })
  assert.equal(picks.anchor, 3000)
  const [{ listing }] = picks.items
  assert.equal(listing.searchRoom.id, 'west/3')
  for (const view of ['grid', 'map']) {
    const { results } = searchListings([house], new URLSearchParams({ max: '3000', view }))
    assert.equal(results[0].searchRoom.rent, 3000)
    assert.equal(listingRoomPath('/rooms/cedar', results[0].searchRoom), '/rooms/cedar?room=west%2F3')
  }
  assert.equal(listingRoomPath('/rooms/cedar', null), '/rooms/cedar')
})
