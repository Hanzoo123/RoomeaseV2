import { prefersReducedMotion } from '../../hooks/useMotion'
import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, BedDouble, GraduationCap, Link2, MapPin } from 'lucide-react'
import { publicUrl } from '../../config/base'
import { useSitePaths } from '../../context/SitePaths'
import { useData } from '../../context/DataContext'
import { distanceKm, formatDistance, VSU_COORDS } from '../../data/mockData'
import { roomProfilePath } from '../../data/rooms'
import { FavoriteButton } from '../../components/listings/RoomCard'
import { RoomStatus } from '../../components/listings/RoomDirectory'
import { RatingBadge } from '../../components/reviews/Stars'
import CopyButton from '../../components/ui/CopyButton'

export function SectionLink({ section, ...props }) {
  const { pathname, search, state } = useLocation()
  return <Link state={{ ...state, restoreScrollKey: undefined }} to={{ pathname, search, hash: `#${section}` }} {...props} />
}

export function ListingHeader({ listing, room, freeBeds }) {
  const paths = useSitePaths()
  const { state } = useLocation()
  const { favorites, toggleFavorite, ratingOf } = useData()
  const path = paths.room(listing.id)
  const publicPath = room ? roomProfilePath(`rooms/${listing.id}`, room.id) : `rooms/${listing.id}`
  const shareUrl = new URL(publicUrl(publicPath), window.location.origin).href
  const back = room ? { pathname: path, search: state?.houseSearch, hash: '#rooms' } : { pathname: paths.browse, search: state?.browseSearch }
  const houseState = { browseSearch: state?.browseSearch, browseKey: state?.browseKey }
  const backState = room ? { ...houseState, restoreScrollKey: state?.houseKey } : { restoreScrollKey: state?.browseKey }
  const parts = [listing.address, listing.area, listing.city].filter(Boolean)
  const address = paths.isPublic ? parts.join(', ') : [...new Set(parts.flatMap((part) => part.split(/, */)))].join(', ')
  return (
    <header className="room-details-header">
      <div className="detail-actions">
        <Link viewTransition={!prefersReducedMotion()} to={back} state={backState} className="room-details-back">
          <ArrowLeft size={18} aria-hidden="true" />
          <span>{room ? listing.name : paths.isPublic ? 'All houses' : 'Browse rooms'}</span>
        </Link>
        <div>
          <CopyButton text={shareUrl} icon={Link2} copiedMessage={room ? 'Room link copied.' : 'House link copied.'} className="ui-button ui-button-small ui-button-secondary">
            Copy link
          </CopyButton>
          <FavoriteButton listing={listing} isFavorite={favorites.includes(listing.id)} onToggle={toggleFavorite} className="tw:border" />
        </div>
      </div>
      <h1 className="room-details-title">{room ? room.name : listing.name}</h1>
      <div className="detail-meta">
        {room ? (
          <>
            <RoomStatus room={room} />
            <span><BedDouble size={17} aria-hidden="true" />{room.type}</span>
            <Link to={{ pathname: path, search: state?.houseSearch, hash: '#location' }} state={houseState}><MapPin size={17} aria-hidden="true" />{listing.area}, {listing.city}</Link>
          </>
        ) : (
          <>
            <SectionLink section="reviews"><RatingBadge rating={ratingOf(listing.id)} /></SectionLink>
            <SectionLink section="location"><MapPin size={17} aria-hidden="true" />{address}</SectionLink>
            <span><GraduationCap size={19} aria-hidden="true" />{formatDistance(distanceKm(listing.coords, VSU_COORDS))} from VSU</span>
            <SectionLink section="rooms" className="room-status" data-open={freeBeds > 0}>
              <BedDouble size={16} aria-hidden="true" />{freeBeds ? `${freeBeds} ${freeBeds === 1 ? 'bed' : 'beds'} available` : 'No open beds'}
            </SectionLink>
          </>
        )}
      </div>
    </header>
  )
}

export function SectionNav({ sections, current }) {
  return (
    <nav className="room-details-nav" aria-label="Listing sections">
      {sections.map(({ id, label, icon: Icon }) => (
        <SectionLink key={id} section={id} aria-current={current === id ? 'location' : undefined}>
          <Icon size={17} aria-hidden="true" />{label}
        </SectionLink>
      ))}
    </nav>
  )
}

export function ListingFacts({ facts }) {
  return (
    <dl className="room-details-facts tw:mb-0" aria-label="At a glance">
      {facts.map(({ icon: Icon, label, value }) => (
        <div key={label} className="room-details-stat">
          <dt><Icon size={20} aria-hidden="true" />{label}</dt>
          <dd className="room-details-stat-value">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
