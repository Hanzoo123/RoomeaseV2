import { Link } from 'react-router-dom'
import { ArrowUpRight, BedDouble, MapPin, Star } from 'lucide-react'
import useBrowseState from '../../hooks/useBrowseState'
import { useData } from '../../context/DataContext'
import { prefersReducedMotion, useRoomPhotoTransition } from '../../hooks/useMotion'
import { availabilityOf, distanceKm, formatDate, formatDistance, formatPeso, GENDER_POLICIES, VSU_COORDS } from '../../data/mockData'
import { listingRoomPath, openBedsLabel, previewRent } from '../../data/rooms'
import { MonthlyRent } from '../dashboard/Collection'
import { FavoriteButton } from './RoomCard'
import { CompareButton } from './CompareControls'
import RoomPreview from './RoomPreview'

export default function WorkspaceRoomCard({ listing, distanceText }) {
  const browseState = useBrowseState()
  const { ratingOf, favorites, toggleFavorite } = useData()
  const path = `/boarder/rooms/${listing.id}`
  const photoTransition = useRoomPhotoTransition(path)
  const room = listing.searchRoom
  const to = listingRoomPath(path, room)
  const rating = ratingOf(listing.id)
  const rent = previewRent(listing)
  const policy = listing.genderPolicy === 'any' ? 'All genders' : GENDER_POLICIES[listing.genderPolicy]
  const distance = distanceText ?? (listing.coords && `${formatDistance(distanceKm(listing.coords, VSU_COORDS))} from VSU`)
  const area = [listing.area, listing.city].filter(Boolean).join(', ')
  const open = room ? room.freeSlots > 0 : listing.availableRooms > 0

  return (
    <article className="ui-panel workspace-room">
      <div className="workspace-cover" style={photoTransition}>
        <RoomPreview listing={listing} />
        <span className="workspace-status" data-state={open ? 'live' : 'full'}>
          {room ? openBedsLabel(room.freeSlots) : availabilityOf(listing)}
        </span>
        <FavoriteButton listing={listing} isFavorite={favorites.includes(listing.id)} onToggle={toggleFavorite} />
      </div>
      <div className="workspace-room-body">
        <div className="tw:flex tw:items-center tw:justify-between tw:gap-3">
          <h2 className="tw:min-w-0 tw:m-0">
            <Link state={browseState} to={to} viewTransition={!prefersReducedMotion()} title={listing.name}>{listing.name}</Link>
          </h2>
          {rating.count > 0 && (
            <span className="workspace-rating" aria-label={`${rating.average.toFixed(1)} out of 5 from ${rating.count} reviews`}>
              <Star size={14} fill="currentColor" aria-hidden="true" />{rating.average.toFixed(1)} ({rating.count})
            </span>
          )}
        </div>
        <p className="workspace-detail">
          <MapPin size={15} aria-hidden="true" />
          <span className="tw:truncate" title={area}>{area}</span>
          {distance && <span className="tw:shrink-0">· {distance}</span>}
        </p>
        <p className="workspace-detail">
          <BedDouble size={15} aria-hidden="true" />
          {[room?.type ?? listing.roomType, policy, `${listing.totalRooms} ${listing.totalRooms === 1 ? 'room' : 'rooms'}`].filter(Boolean).join(' · ')}
        </p>
        {room?.availabilityConfirmedAt && (
          <p className="workspace-detail">
            Availability confirmed <time dateTime={room.availabilityConfirmedAt}>{formatDate(room.availabilityConfirmedAt)}</time>
          </p>
        )}
        <footer>
          <MonthlyRent amount={rent > 0 ? formatPeso(rent) : null} />
          <CompareButton listing={listing} />
          <Link className="ui-button ui-button-primary" viewTransition={!prefersReducedMotion()} state={browseState} to={to} aria-label={`View ${listing.name}`}>View <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </footer>
      </div>
    </article>
  )
}
