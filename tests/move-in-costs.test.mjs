import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatMoveInAmount, moveInTotal, reservationTerms, sameReservationTerms } from '../src/data/moveInCosts.js'

test('unreported move-in charges never add up to a quoted total', () => {
  assert.equal(moveInTotal({}), null)
  assert.equal(moveInTotal({ moveInCosts: { advance: 3000, deposit: null, fees: 0 } }), null)
  assert.equal(formatMoveInAmount(null), 'Ask landlord')
})

test('explicit zeros and centavos count as known prices', () => {
  assert.equal(moveInTotal({ moveInCosts: { advance: 0, deposit: 0, fees: 0 } }), 0)
  assert.equal(formatMoveInAmount(0), '₱0')
  assert.equal(moveInTotal({ moveInCosts: { advance: 0.1, deposit: 0.2, fees: 0 } }), 0.3)
  assert.equal(formatMoveInAmount(moveInTotal({ moveInCosts: { advance: 3000, deposit: 0, fees: 250.5 } })), '₱3,250.50')
})

test('booking terms preserve unknown charges, price changes and room identity', () => {
  const room = { id: 42, rent: 3500, moveInCosts: { advance: 3500, fees: 0 } }
  assert.deepEqual(reservationTerms(room), { expectedRent: 3500, expectedMoveInCosts: { advance: 3500, deposit: null, fees: 0 } })
  assert.ok(sameReservationTerms(room, { ...room, moveInCosts: { ...room.moveInCosts, deposit: null } }))
  assert.equal(sameReservationTerms(room, { ...room, id: 43 }), false)
  assert.equal(sameReservationTerms(room, { ...room, rent: 5500 }), false)
  assert.equal(sameReservationTerms(room, { ...room, moveInCosts: { ...room.moveInCosts, deposit: 0 } }), false)
})
