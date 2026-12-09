import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AirVent, Bath, Bed, BedDouble, BedSingle, BookOpen, Cctv, Check, CookingPot, DoorClosed, Heart, Hourglass, Navigation, SquareParking, Star, Users, Wallet, WashingMachine, Wifi } from 'lucide-react'
import { useRoomPhotoTransition } from '../../hooks/useMotion'
import { useData } from '../../context/DataContext'
import { useRequireBoarder, useSitePaths } from '../../context/SitePaths'
import { useToast } from '../../context/ToastContext'
import { availabilityOf, formatDate, formatPeso, rentLabel } from '../../data/mockData'
import { listingRoomPath, openBedsLabel } from '../../data/rooms'
import { RatingBadge } from '../reviews/Stars'
import { CompareButton } from './CompareControls'
import { MoveInCost, RuleChips } from './RuleChips'
import { ListingImage, Tag } from '../ui'

export const FEATURE_ICONS = {
  'Single Room': BedSingle,
  'Private Room': DoorClosed,
  'Double Sharing': BedDouble,
  'Bed Spacer': Bed,
  Dormitory: Users,
  'Wi-Fi': Wifi,
  Aircon: AirVent,
  'Private CR': Bath,
  Laundry: WashingMachine,
  'Study Area': BookOpen,
  Kitchen: CookingPot,
  CCTV: Cctv,
  Parking: SquareParking,
}

export function FeatureList({ features, className = 'text-xs', iconSize = 14 }) {
  return (
    <ul className={`list-unstyled d-flex flex-wrap column-gap-3 row-gap-1 text-body-secondary mb-0 ${className}`}>
      {features.map((feature) => {
        const Icon = FEATURE_ICONS[feature] ?? BedSingle
        return (
          <li key={feature} className="d-flex align-items-center gap-1">
            <Icon size={iconSize} className="text-body" aria-hidden="true" />
            {feature}
          </li>
        )
      })}
    </ul>
  )
}

export function FavoriteButton({ listing, isFavorite, onToggle, className = '' }) {
  const toast = useToast()
  const requireBoarder = useRequireBoarder()
  // Saving (not removing) plays a short pop; it is switched off again when the animation ends.
  const [pop, setPop] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        if (!requireBoarder('save rooms to your favorites')) return
        onToggle(listing.id)
        if (!isFavorite) setPop(true)
        toast(isFavorite ? `${listing.name} removed from favorites.` : `${listing.name} saved to favorites.`, isFavorite ? 'info' : 'success')
      }}
      onAnimationEnd={(event) => event.animationName === 'heart-pop' && setPop(false)}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? `Remove ${listing.name} from favorites` : `Save ${listing.name} to favorites`}
      className={`fav-btn ${pop ? 'is-pop' : ''} ${className}`}
    >
      <Heart size={16} className={isFavorite ? 'text-danger' : 'text-body'} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  )
}

const REASON_ICONS = { saved: Heart, budget: Wallet, distance: Navigation, amenities: Check, type: Check, rating: Star, scarcity: Hourglass }

// Why a room was picked for this boarder: [{ key, text }].
function Reasons({ reasons }) {
  return (
    <ul className="reason-list" aria-label="Why this room">
      {reasons.map(({ key, text }) => {
        const Icon = REASON_ICONS[key] ?? Check
        return (
          <li key={key}>
            <Icon size={13} aria-hidden="true" />
            {text}
          </li>
        )
      })}
    </ul>
  )
}

function AvailabilityLabel({ listing }) {
  const room = listing.searchRoom
  const position = 'position-absolute top-0 start-0 m-3 shadow-sm'
  if (!room) return <Tag className={position}>{availabilityOf(listing)}</Tag>
  const tone = room.freeSlots > 0 ? 'text-bg-success' : 'text-bg-secondary'
  return <span className={`badge ${tone} ${position}`}>{openBedsLabel(room.freeSlots)}</span>
}

function AvailabilityConfirmed({ room }) {
  if (!room?.availabilityConfirmedAt) return null
  return (
    <p className="text-xs text-body-secondary mb-2">
      Availability confirmed <time dateTime={room.availabilityConfirmedAt}>{formatDate(room.availabilityConfirmedAt)}</time>
    </p>
  )
}

export default function RoomCard({ listing, isFavorite, onToggleFavorite, distance, reasons }) {
  const { ratingOf } = useData()
  const paths = useSitePaths()
  const photoTransition = useRoomPhotoTransition(paths.room(listing.id))
  const extra = listing.amenities.length - 2
  const room = listing.searchRoom
  const roomPath = listingRoomPath(paths.room(listing.id), room)
  const features = [room?.type ?? listing.roomType, ...listing.amenities.slice(0, 2)]
  return (
    <article className="card h-100 overflow-hidden">
      <div className="position-relative">
        <div className="ratio" style={{ '--bs-aspect-ratio': '62.5%', ...photoTransition }}>
          <ListingImage listing={listing} kind="room" />
        </div>
        <AvailabilityLabel listing={listing} />
        <FavoriteButton listing={listing} isFavorite={isFavorite} onToggle={onToggleFavorite} className="position-absolute top-0 end-0 m-3" />
      </div>
      <div className="card-body d-flex flex-column">
        <h3 className="fs-6 fw-semibold mb-1">{listing.name}</h3>
        <p className="small text-body-secondary mb-1">
          {listing.area}, {listing.city}
        </p>
        {distance && (
          <p className="d-flex align-items-center gap-1 text-xs fw-medium text-primary mb-1">
            <Navigation size={12} aria-hidden="true" />
            {distance}
          </p>
        )}
        <RatingBadge rating={ratingOf(listing.id)} className="mb-2" />
        <p className="small text-body-secondary mb-1">
          <span className="fs-5 fw-bold text-body">{room ? formatPeso(room.rent) : rentLabel(listing)}</span> / month
        </p>
        {room && <MoveInCost room={room} className="mb-2" />}
        <AvailabilityConfirmed room={room} />
        <div className="d-flex flex-wrap align-items-center column-gap-3 row-gap-1 mb-2">
          <FeatureList features={features} />
          {extra > 0 && <span className="text-xs text-body-secondary">+{extra} more</span>}
        </div>
        <RuleChips listing={listing} limit={4} className="mb-3" />
        {reasons?.length > 0 && <Reasons reasons={reasons} />}
        <div className="d-flex gap-2 mt-auto">
          <Link viewTransition to={roomPath} className="btn btn-primary flex-grow-1">
            View Details
          </Link>
          <CompareButton listing={listing} />
        </div>
      </div>
    </article>
  )
}

// The public Find Place to Stay card: name and rating on top, amenity pills beside them,
// then the photo with the rent and room details next to it.
export function RoomListCard({ listing, isFavorite, onToggleFavorite, distance }) {
  const { ratingOf } = useData()
  const paths = useSitePaths()
  const photoTransition = useRoomPhotoTransition(paths.room(listing.id))
  const rating = ratingOf(listing.id)
  const pills = listing.amenities.slice(0, 4)
  const extra = listing.amenities.length - pills.length
  const types = listing.roomTypes ?? [listing.roomType]
  const full = listing.availableRooms === 0
  const room = listing.searchRoom
  const roomPath = listingRoomPath(paths.room(listing.id), room)
  return (
    <article className="list-card">
      <header className="list-card-head">
        <div>
          <h3>
            <Link viewTransition to={roomPath}>{listing.name}</Link>
          </h3>
          <p className="list-card-meta">
            {rating.count ? (
              <span className="d-inline-flex align-items-center gap-1">
                <Star size={15} fill="currentColor" className="text-warning" aria-hidden="true" />
                <strong>{rating.average.toFixed(1)}</strong>/5 ({rating.count} {rating.count === 1 ? 'review' : 'reviews'})
              </span>
            ) : (
              <span>No reviews yet</span>
            )}
            <span aria-hidden="true">|</span>
            <span>
              {listing.area}, {listing.city}
            </span>
          </p>
        </div>
        <ul className="amen-pills" aria-label="Amenities">
          {pills.map((amenity) => (
            <li key={amenity}>{amenity}</li>
          ))}
          {extra > 0 && <li>+{extra} more</li>}
        </ul>
      </header>
      <div className="list-card-body">
        <div className="list-card-photo" style={photoTransition}>
          <ListingImage listing={listing} kind="room" />
          <AvailabilityLabel listing={listing} />
          <FavoriteButton listing={listing} isFavorite={isFavorite} onToggle={onToggleFavorite} className="position-absolute top-0 end-0 m-3" />
        </div>
        <div className="list-card-info">
          <p className="mini-label">Room &amp; rent / month</p>
          <dl className="info-list">
            <div>
              <dt>{room?.type ?? types.join(' · ')}</dt>
              <dd><strong>{room ? formatPeso(room.rent) : rentLabel(listing)}</strong></dd>
            </div>
            <div>
              <dt>{room ? 'Beds in this room' : 'Rooms available'}</dt>
              <dd>{room ? openBedsLabel(room.freeSlots) : full ? 'None right now' : `${listing.availableRooms} of ${listing.totalRooms}`}</dd>
            </div>
            {distance && (
              <div>
                <dt className="d-inline-flex align-items-center gap-1">
                  <Navigation size={13} aria-hidden="true" />
                  Distance
                </dt>
                <dd>{distance}</dd>
              </div>
            )}
          </dl>
          {room && <MoveInCost room={room} className="mt-2 mb-2" />}
          <AvailabilityConfirmed room={room} />
          <RuleChips listing={listing} limit={4} className="mt-3 mb-3" />
          <div className="list-card-actions">
            <Link viewTransition to={roomPath} className="pill pill-primary pill-sm">
              View details
            </Link>
            <CompareButton listing={listing} />
          </div>
        </div>
      </div>
    </article>
  )
}
