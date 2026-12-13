import { API_URL } from '../config/api'
import { normalizeApiResponse } from './response'

// The CSRF token from the last answer that carried one (GET /auth/me, sign-in, sign-up).
// It goes back in the X-CSRF-Token header of every request that changes something.
let csrfToken = ''
let sessionRequest

// Parallel requests from a new browser would each create a separate PHP session.
// Let /auth/me establish the cookie before sending any other API traffic.
function readSession() {
  if (!sessionRequest) {
    sessionRequest = request('/auth/me').finally(() => { sessionRequest = undefined })
  }
  return sessionRequest
}

// Calls the PHP API. Never throws: resolves to { ok: true, data } or
// { ok: false, error, fields, code, status }, where error is a message to show.
export async function api(path, options) {
  if (path === '/auth/me') return readSession()
  if (!csrfToken) {
    const session = await readSession()
    if (!session.ok) return session
  }

  const response = await request(path, options)
  if (response.code === 'csrf') {
    const session = await readSession()
    if (session.ok) return request(path, options)
  }
  return response
}

// Public endpoints that show the same data to everyone can load during the session check.
export const publicGet = (path) => request(path)

async function request(path, { method = 'GET', body } = {}) {
  const previousToken = csrfToken
  let response
  try {
    response = await fetch(API_URL + path, {
      method,
      // Never block a protected page indefinitely on a stalled session check.
      signal: path === '/auth/me' ? AbortSignal.timeout?.(15000) : undefined,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(method !== 'GET' && { 'X-CSRF-Token': csrfToken }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    return { ok: false, status: 0, error: 'Can’t reach the RoomEase server. Please try again.' }
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    // A web host may answer an unavailable API route with an HTML error page.
  }
  const result = normalizeApiResponse(payload, response.status)
  // A session check started before sign-in can finish after the token rotated.
  const token = result.ok ? result.data?.csrfToken : null
  if (typeof token === 'string' && token && (path !== '/auth/me' || csrfToken === previousToken)) {
    csrfToken = token
  }
  return result
}
