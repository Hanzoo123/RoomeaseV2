import { useEffect, useState } from 'react'
import { fetchListingRooms } from '../../api/listings'

// Load full room details again whenever the catalog's prices or availability change.
// Returns { loading, rooms, error }.
export default function useListingRooms(listing) {
  const dbId = listing?.dbId
  const key = dbId ? `${dbId}:${JSON.stringify(listing.roomOptions ?? [listing.totalRooms, listing.availableRooms, listing.availableSlots])}` : null
  const [state, setState] = useState({ key: null, rooms: [], error: '' })

  useEffect(() => {
    if (!key) return undefined
    let current = true
    fetchListingRooms(dbId).then((result) => {
      if (current) setState({ key, rooms: result.ok ? result.rooms : [], error: result.ok ? '' : result.error })
    })
    return () => {
      current = false
    }
  }, [key, dbId])

  if (!listing) return { loading: true, rooms: [], error: '' }
  if (!dbId) return { loading: false, rooms: listing.rooms ?? [], error: '' }
  // While newer numbers reload, the rooms already shown stay.
  const loaded = state.key?.startsWith(`${dbId}:`)
  return { loading: !loaded, rooms: loaded ? state.rooms : [], error: loaded ? state.error : '' }
}
