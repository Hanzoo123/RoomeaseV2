import test from 'node:test'
import assert from 'node:assert/strict'
import { boarderSteps, landlordKpis, landlordQueue } from '../src/data/insights.js'

const now = Date.parse('2026-12-15T04:00:00Z')
const listing = {
  id: 'garden', name: 'Garden House', approval: 'Approved', totalRooms: 2, availableRooms: 1, availableSlots: 3,
  rooms: [
    { id: '1', capacity: 1, slotsTaken: 1, isOpen: true },
    { id: '2', capacity: 4, slotsTaken: 1, isOpen: true },
  ],
}
const pending = {
  id: 'new', status: 'Pending', date: '2026-12-14', moveIn: '2027-01-02', listingId: listing.id,
  roomId: '2', roomName: 'Suite 2', roomType: 'Dormitory', rent: 3000,
}
const common = { listingById: () => listing, listings: [listing], conversations: [], now }

test('the first boarder action opens the exact pending request ahead of unread chats', () => {
  const conversations = Array.from({ length: 5 }, (_, id) => ({ id, unread: 1, otherName: 'Alex' }))
  const [next] = boarderSteps({ ...common, reservations: [pending], conversations })
  assert.equal(next.title, 'Garden House')
  assert.equal(next.actions[0].to, '/boarder/reservations#reservation-new')
  assert.match(next.detail, /Suite 2.*₱3,000.*Jan 2, 2027/)
})

test('current residents stay first after months, with completed and expired stays omitted', () => {
  const old = { ...pending, status: 'Approved', date: '2026-01-01', moveIn: '2026-01-15' }
  const reservations = [
    pending,
    { ...old, id: 'previous', stayStatus: 'moved_out', decidedAt: '2026-12-14' },
    { ...old, id: 'legacy' },
    { ...old, id: 'hold', stayStatus: 'reserved' },
    { ...old, id: 'home', stayStatus: 'moved_in' },
  ]
  const steps = boarderSteps({ ...common, reservations })
  assert.deepEqual(steps.map((item) => item.label), ['Current stay', 'Approved · Awaiting move-in', 'Pending request'])
  assert.equal(steps[0].actions[0].to, '/boarder/my-room#reservation-home')
})

test('a declined request shows its reason and no longer counts as pending', () => {
  const reservations = [{ ...pending, status: 'Declined', landlordNote: 'No beds for January.' }]
  const [next] = boarderSteps({ ...common, reservations })
  assert.match(next.detail, /No beds for January/)
  assert.equal(landlordKpis({ ...common, reservations }).waiting.count, 0)
  assert.deepEqual(landlordQueue({ ...common, reservations }), [])
})

test('landlords see the oldest request first and availability for the requested room only', () => {
  const reservations = [pending, { ...pending, id: 'old', date: '2026-12-10', roomId: '1' }]
  const queue = landlordQueue({ ...common, reservations })
  assert.deepEqual(queue.map((item) => [item.reservation.id, item.slotsLeft]), [['old', 0], ['new', 3]])
  const listings = [listing, { ...listing, removed: true }, { ...listing, approval: 'Pending' }]
  const summary = landlordKpis({ listings, reservations, now })
  assert.equal(summary.waiting.count, 2)
  assert.equal(summary.occupancy.freeSlots, 3)
  assert.equal(summary.occupancy.freeRooms, 1)
})

test('empty dashboards have no waiting tasks or fabricated metrics', () => {
  const empty = { ...common, listings: [], reservations: [] }
  assert.deepEqual(boarderSteps(empty), [])
  assert.deepEqual(landlordQueue(empty), [])
  assert.deepEqual(landlordKpis(empty), { waiting: { count: 0, oldest: 0 }, occupancy: null, approval: null, reply: null })
})

test('alternatives after a decline require an open bed at the requested budget and type', () => {
  const reservations = [{ ...pending, status: 'Declined' }]
  const alternative = {
    id: 'terrace', roomOptions: [
      { ...pending, type: 'Dormitory', freeSlots: 0, rent: 2000 },
      { ...pending, type: 'Dormitory', freeSlots: 1, rent: 5000 },
      { ...pending, type: 'Single Room', freeSlots: 1, rent: 2000 },
    ],
  }
  const next = () => boarderSteps({ ...common, reservations, listings: [alternative] })[0]
  assert.equal(next().actions[0].to, '/boarder/browse')
  alternative.roomOptions[1].rent = 3500
  assert.equal(next().actions[0].to, '/boarder/browse?available=1&roomType=Dormitory&max=4000')
})
