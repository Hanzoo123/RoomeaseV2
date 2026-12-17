import test from 'node:test'
import assert from 'node:assert/strict'
import { bedCounts, requestSeries, trackedRent } from '../src/pages/landlord/landlordOverview.js'

test('a closed room can hold boarders without making unused beds bookable', () => {
  assert.deepEqual(bedCounts([]), { total: 0, open: 0, taken: 0, closed: 0, percent: 0 })
  const rooms = [
    { capacity: 4, slotsTaken: 1, isOpen: false },
    { capacity: 2, slotsTaken: 1, isOpen: true },
  ]
  assert.deepEqual(bedCounts(rooms), { total: 6, open: 1, taken: 2, closed: 3, percent: 33 })
})

test('estimated rent covers only tracked current or reserved stays with a rent', () => {
  const hold = { status: 'Approved', stayStatus: 'reserved', rent: 3500 }
  const active = { ...hold, rent: 2500, stayStatus: 'moved_in' }
  assert.deepEqual(trackedRent([
    hold, active, { ...hold, rent: null }, { ...hold, status: 'Cancelled' },
    { ...hold, stayStatus: 'awaiting' }, { ...active, stayStatus: 'moved_out' },
  ]), [hold, active])
})

test('trend ranges are inclusive and count each submission once across a year boundary', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2027, 0, 3, 12) })
  const requests = ['2026-01-31', '2026-02-01', '2026-12-04', '2026-12-05', '2027-01-03', '2027-01-03'].map((date) => ({ date }))
  for (const [range, firstKey, count, length] of [
    ['12M', '2026-02', 5, 12], ['6M', '2026-08', 4, 6], ['30D', '2026-12-05', 3, 30],
  ]) {
    const points = requestSeries(requests, range)
    assert.equal(points.length, length)
    assert.equal(points[0].key, firstKey)
    assert.equal(points.at(-1).count, 2)
    assert.equal(points.reduce((total, row) => total + row.count, 0), count)
  }
})
