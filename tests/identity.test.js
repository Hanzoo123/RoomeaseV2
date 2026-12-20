import test from 'node:test'
import assert from 'node:assert/strict'
import { appUserId, appLandlordId, appListingId } from '../src/api/ids.js'

test('reused names and email addresses cannot claim fixture identities', () => {
  const landlord = { name: 'Juan Dela Cruz', id: 44, email: 'juan@roomease.ph' }
  assert.equal(appUserId(landlord), 'db-44')
  assert.equal(appLandlordId(landlord), 'db-44')
  const listing = { id: 12, landlord, name: 'Sunrise Boarding House' }
  assert.equal(appListingId(listing), 'db-12')
  assert.equal(appListingId({ ...listing, id: 13 }), 'db-13')
  assert.equal(appListingId({ id: 1, legacySlug: 'sunrise', name: 'Renamed' }), 'sunrise')
})
