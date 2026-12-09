import { API_URL } from '../config/api'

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
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(method !== 'GET' && { 'X-CSRF-Token': csrfToken }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    return { ok: false, status: 0, error: 'Can’t reach the RoomEase server. Is WAMP running?' }
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    // Not JSON: usually a WAMP error page.
  }
  if (!payload) {
    return {
      ok: false,
      status: response.status,
      error: response.status === 404 ? 'The RoomEase API wasn’t found. Is the project inside C:\\wamp64\\www?' : 'The server sent an unexpected answer. Please try again.',
    }
  }
  // A session check started before sign-in can finish after the token rotated.
  if (payload.data?.csrfToken && (path !== '/auth/me' || csrfToken === previousToken)) {
    csrfToken = payload.data.csrfToken
  }
  return payload.ok
    ? { ok: true, status: response.status, data: payload.data }
    : { ok: false, status: response.status, error: payload.error, fields: payload.fields, code: payload.code }
}
