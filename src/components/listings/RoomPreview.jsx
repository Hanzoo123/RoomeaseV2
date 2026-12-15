import { useState } from 'react'
import { ROOM_TYPE_INFO } from '../../data/mockData'
import { publicUrl } from '../../config/base'
import { ListingImage } from '../ui'

// Keep the source visible when substituting a room-type sample for a missing photo.
export default function RoomPreview({ listing }) {
  const room = listing.searchRoom
  const [failed, setFailed] = useState([])
  const cover = [room?.photos?.[0], listing.photos?.[0], listing.photo].find((src) => src && !failed.includes(src))
  const type = room?.type ?? listing.roomType
  const daytime = !cover && type === 'Single Room' && listing.art?.room === 'single'
  const sample = daytime ? 'images/pages/rooms-day-night.webp' : ROOM_TYPE_INFO[type]?.photo
  const src = cover || (sample && publicUrl(sample))
  if (!src || failed.includes(src)) {
    return <ListingImage listing={{ ...listing, photos: [], photo: null }} kind="room" />
  }
  return (
    <>
      <img src={src} className={daytime ? 'room-daytime' : undefined} alt="" loading="lazy" onError={() => setFailed((items) => [...items, src])} />
      {!cover && <span className="room-sample">Sample photo</span>}
    </>
  )
}
