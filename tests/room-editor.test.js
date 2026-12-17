import assert from 'node:assert/strict'
import test from 'node:test'
import { formRoom, heldBeds, MAX_ROOMS, roomErrors, roomValues } from '../src/data/rooms.js'

const room = formRoom({ name: 'Room 1', rent: 1500 })

test('monthly rent preserves whole peso amounts pasted from listings', () => {
  for (const [rent, expected] of [['₱975.00', 975], ['₱1,000.00', 1000], ['1500', 1500], ['  ₱ 1,500  ', 1500], ['100', 100], ['100,000.00', 100000]]) {
    const fields = { ...room, rent }
    assert.deepEqual(roomErrors([fields]), {})
    assert.equal(roomValues(fields).rent, expected)
  }
})

test('rent validation rejects mixed, malformed, negative or out-of-range amounts', () => {
  for (const rent of ['₱1,500 / 2 pax', '-1500', '1500.25', '1.5k', '1,50', '2 000', '1e3', '99', '100001', '1000000', '']) {
    assert.ok(roomErrors([{ ...room, rent }])['rooms.0.rent'], rent)
  }
})

test('bed counts reject negative, fractional and mixed inputs without combining digits', () => {
  for (const field of ['capacity', 'slotsTaken']) {
    for (const value of ['-1', '1.5', '1/2', '10 beds', '1e1']) {
      assert.ok(roomErrors([{ ...room, capacity: '20', [field]: value }])[`rooms.0.${field}`], value)
    }
  }
})

test('one-room editor checks sibling names and total capacity for the listing', () => {
  const sibling = { name: '  ROOM 1  ' }
  assert.ok(roomErrors([room], [sibling])['rooms.0.name'])
  assert.ok(roomErrors([sibling, room])['rooms.1.name'])
  assert.deepEqual(roomErrors([room], [{ name: 'Room 2' }]), {})
  const others = Array.from({ length: MAX_ROOMS }, (_, i) => ({ name: 'Unit ' + i }))
  assert.ok(roomErrors([room], others).rooms)
  assert.deepEqual(roomErrors([room], others.slice(1)), {})
})

test('only approved, tracked stays in the edited room protect the bed count', () => {
  const stay = { listingId: 'a', roomId: '1', status: 'Approved', stayStatus: 'reserved' }
  const rows = [
    stay, { ...stay, stayStatus: 'moved_in' }, { ...stay, stayStatus: 'moved_out' },
    { ...stay, stayStatus: null }, { ...stay, status: 'Cancelled' },
    { ...stay, roomId: '2' }, { ...stay, listingId: 'b' },
  ]
  assert.equal(heldBeds(rows, 'a', '1'), 2)
  assert.equal(heldBeds(rows, 'a', '3'), 0)
})
