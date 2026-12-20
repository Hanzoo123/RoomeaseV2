import { BASE_PATH } from './base'

// Built sites share the admin panel's database. The Vite dev server also supports an offline demo.
export const USE_API = import.meta.env.PROD || import.meta.env.VITE_USE_API !== 'false'

// With `npm run dev`, Vite forwards /backend/… to WAMP (see vite.config.js).
export const API_URL = `${BASE_PATH}backend/api`

// A file the API saved (e.g. a profile photo), from its path relative to backend/.
export function backendFileUrl(path) {
  if (!path) return null
  if (path.startsWith('uploads/listings/')) return `${API_URL}/listing-photos/${encodeURIComponent(path.slice(17))}`
  return `${BASE_PATH}backend/${path}`
}

// Passwords of the demo accounts in database/roomease.sql.
export const API_DEMO_PASSWORDS = { boarder: 'Boarder#2026', landlord: 'Landlord#2026' }
