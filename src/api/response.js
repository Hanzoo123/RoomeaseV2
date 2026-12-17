// Hosting platforms can return their own JSON or HTML when an API route is unavailable.
// Only RoomEase responses may supply text for the UI or details for retry logic.
export function normalizeApiResponse(payload, status) {
  if (status >= 200 && status < 300 && payload?.ok === true && Object.hasOwn(payload, 'data')) {
    return { ok: true, status, data: payload.data }
  }

  if (payload?.ok === false && typeof payload.error === 'string' && payload.error.trim()) {
    const fields = payload.fields && typeof payload.fields === 'object' && !Array.isArray(payload.fields)
      ? Object.fromEntries(Object.entries(payload.fields).filter(([, value]) => typeof value === 'string'))
      : undefined
    return { ok: false, status, error: payload.error, fields, code: typeof payload.code === 'string' ? payload.code : undefined }
  }

  return {
    ok: false,
    status,
    error: status === 404
      ? 'This site can’t reach the RoomEase API. Please contact the site administrator.'
      : 'The RoomEase server returned an unexpected response. Please try again.',
  }
}

// A host's own 404 (or a missing API route) says nothing about the listing.
export function deletionConfirmed(result) {
  return result.ok || (result.status === 404 && result.code === 'listing_missing')
}
