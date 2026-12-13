import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, MapPin } from 'lucide-react'
import { useSitePaths } from '../../context/SitePaths'
import { formatDateTime, formatPeso } from '../../data/mockData'
import { freeSlotsOf } from '../../data/rooms'
import LivingHere from '../../components/listings/LivingHere'
import PhotoGallery from '../../components/listings/PhotoGallery'
import { RoomStatus } from '../../components/listings/RoomDirectory'
import { FeatureList } from '../../components/listings/RoomCard'

export default function RoomProfile({ listing, room, children }) {
  const { state } = useLocation()
  const path = useSitePaths().room(listing.id)
  const facts = [
    ['Monthly rent', formatPeso(room.rent)],
    ['Total beds', room.capacity],
    ['Beds taken', room.slotsTaken],
    ['Open beds', freeSlotsOf(room)],
  ]
  return (
    <div className="room-details">
      <header className="room-details-header">
        <Link state={state} className="room-details-back d-inline-flex align-items-center gap-1 small mb-3" to={`${path}#rooms`}><ArrowLeft size={16} />{listing.name}</Link>
        <h1 className="room-details-title mb-2">{room.name}</h1>
        <div className="d-flex align-items-center flex-wrap gap-3">{room.type}<RoomStatus room={room} /></div>
      </header>

      {room.photos?.length > 0 && <PhotoGallery key={room.id} listing={{ ...listing, name: room.name, photos: room.photos }} layout="wide" />}
      <div className="room-details-grid">
        <div className="room-details-overview">
          <dl className="room-details-facts mb-0">
            {facts.map(([label, value]) => <div key={label} className="room-details-stat">
              <dt className="text-xs fw-normal text-body-secondary">{label}</dt>
              <dd className="room-details-stat-value fw-semibold mb-0">{value}</dd>
            </div>)}
          </dl>
          {room.availabilityConfirmedAt && <p className="small text-body-secondary mb-0">Availability checked {formatDateTime(room.availabilityConfirmedAt)}</p>}
          {room.description && <section><h2 className="h5">About this room</h2><p className="room-note">{room.description}</p></section>}
        </div>
        {children}
        <div className="room-details-sections">
          <LivingHere listing={listing} title="Terms at this boarding house" plain />
          {listing.amenities.length > 0 && <section className="room-details-section"><h2 className="h5">Property amenities</h2><FeatureList features={listing.amenities} className="small" iconSize={16} /></section>}
          <section className="room-details-section">
            <h2 className="h5">{listing.name}</h2>
            <p className="small"><MapPin size={16} className="me-2" />{[listing.address, listing.area, listing.city].filter(Boolean).join(', ')}</p>
            <div className="d-flex flex-wrap gap-2"><Link state={state} className="btn btn-outline-secondary btn-sm" to={`${path}#location`}>View map</Link>
              <Link state={state} className="btn btn-outline-primary btn-sm" to={`${path}#rooms`}>See all rooms</Link></div>
          </section>
        </div>
      </div>
    </div>
  )
}
