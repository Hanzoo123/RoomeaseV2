import test from 'node:test'
import assert from 'node:assert/strict'
import { activeReservationFor, awaitingMoveIn, hasStayed, manilaDate, moveInError, moveInMessage } from '../src/data/reservations.js'

const now = Date.parse('2026-12-11T04:00:00Z')
const old = { listingId: 'house', status: 'Approved', moveIn: '2026-09-01' }

test('an ongoing stay takes precedence at the same property regardless of age', () => {
  const resident = { ...old, stayStatus: 'moved_in' }
  const records = [{ listingId: 'house', status: 'Pending' }, resident]
  assert.equal(activeReservationFor(records, 'house', now), resident)
  assert.equal(activeReservationFor(records, 'other', now), undefined)
  assert.equal(awaitingMoveIn(resident), false)
  assert.equal(moveInMessage(resident), undefined)
})

test('a tracked hold lasts until released, and the legacy cutoff is inclusive', () => {
  const find = (changes) => activeReservationFor([{ ...old, ...changes }], 'house', now)
  assert.match(moveInMessage(find({ stayStatus: 'reserved' })), /move-in/)
  assert.equal(find({ stayStatus: 'moved_out', moveIn: '2026-12-10' }), undefined)
  assert.equal(find({ status: 'Cancelled' }), undefined)
  assert.equal(find({}), undefined)
  assert.ok(find({ moveIn: '2026-11-11' }))
})

test('the booking calendar rolls over at midnight in Manila', () => {
  assert.equal(manilaDate(Date.parse('2026-12-31T15:59:59.999Z')), '2026-12-31')
  assert.equal(manilaDate(Date.parse('2026-12-31T16:00:00.000Z')), '2027-01-01')
})

test('reviews require a recorded move-in by this boarder at this property', () => {
  const allowed = (stayStatus, changes = {}) => hasStayed([{ ...old, boarderId: 'guest', stayStatus, ...changes }], 'guest', 'house')
  assert.equal(allowed('reserved'), false)
  assert.equal(allowed(undefined), false)
  assert.equal(allowed('moved_in'), true)
  assert.equal(allowed('moved_out'), true)
  assert.equal(allowed('moved_in', { listingId: 'other' }), false)
  assert.equal(allowed('moved_in', { boarderId: 'other' }), false)
  assert.equal(allowed('moved_in', { status: 'Cancelled' }), false)
})

test('move-in validation rejects invalid dates and accepts both ends of the calendar year', () => {
  const validate = (value) => moveInError(value, '2028-02-29')
  assert.match(validate(''), /Choose/)
  assert.match(validate('2029-02-29'), /Choose/)
  assert.match(validate('2028-02-28'), /past/)
  assert.equal(validate('2028-02-29'), '')
  assert.equal(validate('2029-03-01'), '')
  assert.match(validate('2029-03-02'), /next year/)
})
