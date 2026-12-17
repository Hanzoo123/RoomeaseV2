import test from 'node:test'
import assert from 'node:assert/strict'
import { directoryRooms, comparisonRooms } from '../src/data/roomDirectory.js'

const rooms = [
  { id: 4, isOpen: false, capacity: 10, slotsTaken: 0, type: 'Dormitory', rent: 500 },
  { id: 2, isOpen: true, capacity: 1, slotsTaken: 1, type: 'Single Room', rent: 800 },
  { id: 'demo', isOpen: true, capacity: 3, slotsTaken: 0, type: 'Dormitory', rent: 1500, moveInCosts: { advance: 0, deposit: 0, fees: null } },
  { id: 3, isOpen: true, capacity: 2, slotsTaken: 1, type: 'Dormitory', rent: 1200, moveInCosts: { advance: 600, deposit: 0, fees: 200 } },
  { id: 1, isOpen: true, capacity: 1, slotsTaken: 0, type: 'Single Room', rent: 2100, moveInCosts: { advance: 0, deposit: 0, fees: 0 } },
]
const ids = (options) => directoryRooms(rooms, options).map((room) => room.id)

test('available matches come first without mutating the room inventory', () => {
  assert.deepEqual(ids({ matchId: '1' }), [1, 3, 'demo', 4, 2])
  assert.deepEqual(ids({ matchId: '2' }), [3, 'demo', 1, 2, 4])
  assert.deepEqual(rooms.map((room) => room.id), [4, 2, 'demo', 3, 1])
})

test('sorting and filters combine, excluding paused and full rooms when requested', () => {
  assert.deepEqual(ids({ openOnly: true, type: 'Dormitory', order: 'beds' }), ['demo', 3])
  assert.deepEqual(ids({ type: 'Single Room', order: 'rent' }), [2, 1])
  assert.deepEqual(ids({ order: 'move-in' }), [1, 3, 4, 2, 'demo'])
})

test('comparison preserves order, ignores stale and duplicate picks, caps at three', () => {
  assert.deepEqual(comparisonRooms(rooms, ['demo', '99', '2', 'demo', '4', '1']), [rooms[2], rooms[1], rooms[0]])
})
