import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatMoveInAmount, moveInTotal } from '../src/data/moveInCosts.js'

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
