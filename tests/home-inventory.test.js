import assert from 'node:assert/strict'
import test from 'node:test'
import { homeInventory } from '../src/data/homeInventory.js'
import { searchListings } from '../src/components/listings/searchListings.js'

const ratingOf = (id) => ({ average: id === 2 ? 4.9 : 4.2, count: 3 })
const listings = [
  {
    id: 1, area: 'Near VSU', roomOptions: [
      { id: 10, type: 'Single Room', rent: 750, freeSlots: 0 },
      { id: 11, type: 'Single Room', rent: 3000, freeSlots: 1 },
      { id: 12, type: 'Bed Spacer', rent: 1550, freeSlots: 2 },
    ],
  },
  { id: 2, area: 'Near VSU', rooms: [{ id: 20, type: 'Single Room', rent: 2200, capacity: 1, slotsTaken: 0, isOpen: true }] },
  { id: 3, area: 'San Isidro', rooms: [{ id: 30, type: 'Dormitory', rent: 500, capacity: 6, slotsTaken: 2, isOpen: false }] },
]

test('home shows open inventory, counts each house once and matches the filtered results', () => {
  const { open, types, areas } = homeInventory(listings, ratingOf)
  assert.deepEqual(open.map((item) => item.searchRoom.id), [20, 12])
  assert.deepEqual(areas, [{ name: 'Near VSU', count: 2, rent: 1550 }])
  assert.deepEqual(types, [{ name: 'Single Room', rent: 2200 }, { name: 'Bed Spacer', rent: 1550 }])
  for (const type of types) {
    const params = new URLSearchParams({ roomType: type.name, available: '1', sort: 'price-asc' })
    const { results } = searchListings(listings, params, null, ratingOf)
    assert.equal(type.rent, results[0].searchRoom.rent)
  }
})

test('home does not advertise prices for closed rooms or listings without rooms', () => {
  assert.deepEqual(homeInventory([listings[2], { id: 4, price: 1000 }], ratingOf), { open: [], areas: [], types: [] })
})
