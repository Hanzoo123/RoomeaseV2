import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeApiResponse } from '../src/api/response.js'

test('a hosting provider’s JSON error exposes only a text message to the app', () => {
  const response = normalizeApiResponse({ error: { code: 'NOT_FOUND', message: 'Resource not found' } }, 404)
  assert.equal(response.ok, false)
  assert.equal(typeof response.error, 'string')
  assert.match(response.error, /RoomEase API/)
})

test('a rewrite serving HTML or an invalid success envelope becomes a recoverable error', () => {
  for (const payload of [null, { ok: true }, { ok: 'true', data: [] }]) {
    const response = normalizeApiResponse(payload, 200)
    assert.equal(response.ok, false)
    assert.equal(typeof response.error, 'string')
  }
})

test('valid API successes and field errors preserve their contract', () => {
  assert.deepEqual(normalizeApiResponse({ ok: true, data: null }, 200), { ok: true, status: 200, data: null })
  assert.deepEqual(normalizeApiResponse({ ok: false, error: 'Try again.', code: 'csrf', fields: { email: 'Required', other: {} } }, 403), {
    ok: false,
    status: 403,
    error: 'Try again.',
    code: 'csrf',
    fields: { email: 'Required' },
  })
})
