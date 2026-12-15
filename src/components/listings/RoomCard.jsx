import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AirVent, Bath, Bed, BedDouble, BedSingle, BookOpen, Cctv, Check, ChevronRight, CookingPot, DoorClosed, Heart, Hourglass, LayoutGrid, MapPin, Navigation, SquareParking, Star, Users, Wallet, WashingMachine, Wifi } from 'lucide-react'
import { prefersReducedMotion, useRoomPhotoTransition } from '../../hooks/useMotion'
import { useData } from '../../context/DataContext'
import useBrowseState from '../../hooks/useBrowseState'
import { useRequireBoarder, useSitePaths } from '../../context/SitePaths'
import { useToast } from '../../context/ToastContext'
import { availabilityOf, formatDate, formatPeso, GENDER_POLICIES, rentLabel } from '../../data/mockData'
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
    <ul className={`tw:list-none tw:pl-0 tw:flex tw:flex-wrap tw:gap-x-4 tw:gap-y-1 tw:text-muted tw:mb-0 ${className}`}>
      {features.map((feature) => {
        const Icon = FEATURE_ICONS[feature] ?? BedSingle
        return (
          <li key={feature} className="tw:flex tw:items-center tw:gap-1">
            <Icon size={iconSize} className="tw:text-ink" aria-hidden="true" />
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
  const { favoritesReady, favoritesError, isFavoritePending, reloadFavorites } = useData()
  const [pop, setPop] = useState(false)
  const saving = isFavoritePending(listing.id)
  const busy = saving || !favoritesReady
  let label = isFavorite ? `Remove ${listing.name} from favorites` : `Save ${listing.name} to favorites`
  if (!favoritesReady) label = 'Loading favorites'
  else if (favoritesError) label = 'Retry loading favorites'
  else if (saving) label = isFavorite ? `Removing ${listing.name} from favorites` : `Saving ${listing.name} to favorites`

  async function handleClick() {
    if (busy || !requireBoarder('save rooms to your favorites')) return
    if (favoritesError) {
      toast('Couldn’t load favorites. Checking again…', 'info')
      return reloadFavorites()
    }
    setPop(false)
    if (!(await onToggle(listing.id))) return
    if (!isFavorite && !prefersReducedMotion()) setPop(true)
    toast(isFavorite ? `${listing.name} removed from favorites.` : `${listing.name} saved to favorites.`, isFavorite ? 'info' : 'success')
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      onAnimationEnd={(event) => event.animationName === 'heart-pop' && setPop(false)}
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      aria-pressed={isFavorite}
      aria-label={label}
      title={label}
      className={`fav-btn ${pop && isFavorite ? 'is-pop' : ''} ${className}`}
    >
      {busy ? <Hourglass size={16} aria-hidden="true" /> :
        <Heart size={16} className={isFavorite ? 'tw:text-danger' : 'tw:text-ink'} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />}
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
  const position = 'tw:absolute tw:top-0 tw:start-0 tw:m-4 tw:shadow-sm'
  if (!room) return <Tag className={position}>{availabilityOf(listing)}</Tag>
  const tone = room.freeSlots > 0 ? 'ui-solid-success' : 'ui-solid-secondary'
  return <span className={`ui-tag ${tone} ${position}`}>{openBedsLabel(room.freeSlots)}</span>
}

function AvailabilityConfirmed({ room }) {
  if (!room?.availabilityConfirmedAt) return null
  return (
    <p className="text-xs tw:text-muted tw:mb-2">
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
  const browseState = useBrowseState()
  const roomPath = listingRoomPath(paths.room(listing.id), room)
  const features = [room?.type ?? listing.roomType, ...listing.amenities.slice(0, 2)]
  return (
    <article className="boarding-house-card ui-panel tw:h-full tw:overflow-hidden">
      <div className="tw:relative">
        <div className="ui-media" style={photoTransition}>
          <ListingImage listing={listing} kind="room" />
        </div>
        <AvailabilityLabel listing={listing} />
        <FavoriteButton listing={listing} isFavorite={isFavorite} onToggle={onToggleFavorite} className="tw:absolute tw:top-0 tw:end-0 tw:m-4" />
      </div>
      <div className="ui-panel-body tw:flex tw:flex-col">
        <h3 className="tw:text-[1rem] tw:font-semibold tw:mb-1">{listing.name}</h3>
        <p className="ui-small tw:text-muted tw:mb-1">
          {listing.area}, {listing.city}
        </p>
        {distance && (
          <p className="tw:flex tw:items-center tw:gap-1 text-xs tw:font-medium tw:text-action tw:mb-1">
            <Navigation size={12} aria-hidden="true" />
            {distance}
          </p>
        )}
        <RatingBadge rating={ratingOf(listing.id)} className="tw:mb-2" />
        <p className="ui-small tw:text-muted tw:mb-1">
          <span className="tw:text-[1.25rem] tw:font-bold tw:text-ink">{room ? formatPeso(room.rent) : rentLabel(listing)}</span> / month
        </p>
        {room && <MoveInCost room={room} className="tw:mb-2" />}
        <AvailabilityConfirmed room={room} />
        <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-x-4 tw:gap-y-1 tw:mb-2">
          <FeatureList features={features} />
          {extra > 0 && <span className="text-xs tw:text-muted">+{extra} more</span>}
        </div>
        <RuleChips listing={listing} limit={4} className="tw:mb-4" />
        {reasons?.length > 0 && <Reasons reasons={reasons} />}
        <div className="tw:flex tw:gap-2 tw:mt-auto">
          <Link viewTransition state={browseState} to={roomPath} className="ui-button ui-button-primary tw:grow">
            View Details
          </Link>
          <CompareButton listing={listing} />
        </div>
      </div>
    </article>
  )
}

// The listing card previews the room selected by the current search.
export function RoomListCard({ listing, isFavorite, onToggleFavorite, distance }) {
  const { ratingOf } = useData()
  const paths = useSitePaths()
  const photoTransition = useRoomPhotoTransition(paths.room(listing.id))
  const rating = ratingOf(listing.id)
  const room = listing.searchRoom
  const browseState = useBrowseState()
  const roomPath = listingRoomPath(paths.room(listing.id), room)
  const policy = listing.genderPolicy === 'any' ? 'All genders' : GENDER_POLICIES[listing.genderPolicy]
  const rent = room?.rent ?? (listing.totalRooms > 0 ? listing.price : null)
  const area = [listing.area, listing.city].filter(Boolean).join(', ')

  return (
    <article className="boarding-house-card list-card">
      <div className="list-card-photo" style={photoTransition}>
        <ListingImage listing={listing} kind="room" />
        <AvailabilityLabel listing={listing} />
        <FavoriteButton listing={listing} isFavorite={isFavorite} onToggle={onToggleFavorite} className="tw:absolute tw:top-0 tw:end-0 tw:m-4" />
      </div>
      <div className="list-card-summary">
        <div className="list-card-title">
          <h3><Link viewTransition state={browseState} to={roomPath} title={listing.name}>{listing.name}</Link></h3>
          {rating.count > 0 && (
            <span className="ui-small tw:whitespace-nowrap" aria-label={`${rating.average.toFixed(1)} out of 5 from ${rating.count} reviews`}>
              <Star size={15} fill="currentColor" className="tw:text-warning" aria-hidden="true" /> {rating.average.toFixed(1)} ({rating.count})
            </span>
          )}
        </div>
        {area && <p><MapPin size={16} aria-hidden="true" /> <span title={area}>{area}</span></p>}
        {distance && <p><Navigation size={16} aria-hidden="true" /> <span title={distance}>{distance}</span></p>}
        {paths.isPublic ? (
          <>
            <p><BedDouble size={16} aria-hidden="true" />{room?.type ?? listing.roomType}{policy && ` · ${policy}`}</p>
            <div className="tw:mt-auto">
              <div className="list-card-rent">
                {rent > 0 ? <><strong className="list-card-price">{formatPeso(rent)}</strong> / month</> : 'Ask about rent'}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="tw:flex tw:flex-wrap tw:gap-2 tw:my-2">
              {policy && <span className="ui-tag tw:rounded-full ui-tint-success ui-ink-success"><Users size={14} aria-hidden="true" /> {policy}</span>}
              {(room?.type || listing.roomType) && <span className="ui-tag tw:rounded-full ui-tint-primary ui-ink-primary">{room?.type ?? listing.roomType}</span>}
            </div>
            <div className="tw:mt-auto">
              <strong className="tw:text-[min(1.5rem,1.275rem+0.3vw)] list-card-price">{rent == null ? 'Ask landlord' : formatPeso(rent)}</strong>
              {rent != null && <> / month<small className="tw:block tw:text-muted">Starting price</small></>}
            </div>
          </>
        )}
      </div>
      <footer className="list-card-footer">
        <span className="tw:me-auto"><LayoutGrid size={16} aria-hidden="true" /> {listing.totalRooms} {listing.totalRooms === 1 ? 'room' : 'rooms'}</span>
        <CompareButton listing={listing} />
        <Link viewTransition state={browseState} to={roomPath} className="pill pill-primary pill-sm" aria-label={`View ${listing.name}`}>View <ChevronRight size={16} aria-hidden="true" /></Link>
      </footer>
    </article>
  )
}
