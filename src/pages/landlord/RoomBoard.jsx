import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, BedDouble, CalendarCheck, DoorClosed, DoorOpen } from 'lucide-react'
import { freeSlotsOf } from '../../data/rooms'
import { formatPeso } from '../../data/mockData'
import { bedCounts } from './landlordOverview'
import { roomStatus } from './propertyInventory'
import './room-board.css'

export function BedSummary({ listings, requests }) {
  const rooms = listings.flatMap((listing) => listing.rooms)
  const beds = bedCounts(rooms)
  const roomIds = new Map(listings.map((listing) => [listing.id, new Set(listing.rooms.map((room) => room.id))]))
  const reserved = requests.filter((request) => roomIds.get(request.listingId)?.has(request.roomId) &&
    request.status === 'Approved' && request.stayStatus === 'reserved').length
  const stats = [
    ['Available', beds.open, DoorOpen, 'available', 'Free beds in open rooms'],
    ['Occupied', Math.max(0, beds.taken - reserved), BedDouble, 'occupied', 'Beds in use'],
    ['Reserved', reserved, CalendarCheck, 'reserved', 'Awaiting arrival'],
    ['Closed', beds.closed, DoorClosed, 'closed', 'Empty beds on pause'],
  ]
  return (
    <dl className="bed-summary" aria-label="Bed counts">
      {stats.map(([label, value, Icon, tone, hint]) => (
        <div key={label} data-room-tone={tone} title={hint}>
          <dt><Icon aria-hidden="true" size={17} />{label} beds</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function roomLabel(room) {
  const free = freeSlotsOf(room)
  if (!room.isOpen) return 'Closed'
  if (!free) return 'Full'
  return free + (free === 1 ? ' free bed' : ' free beds')
}

export function RoomGrid({ rooms, listing, onOpen }) {
  const { hash } = useLocation()
  return (
    <div className="room-grid">
      {rooms.map((room) => {
        const id = 'inventory-' + room.id
        const label = roomLabel(room)
        return (
          <button key={room.id} type="button" id={id} className="room-box" data-room-tone={roomStatus(room)}
            aria-current={hash === '#' + id ? 'location' : undefined}
            aria-haspopup="dialog" aria-label={`${listing.name}, ${room.name}, ${label}. Manage room`}
            onClick={() => onOpen(room)}>
            <strong title={room.name}>{room.name}</strong>
            <span className="room-state">{label}</span>
            <span className="room-price">{formatPeso(room.rent)}/mo</span>
          </button>
        )
      })}
    </div>
  )
}

export function RoomBoard({ listings, requests }) {
  const [propertyId, setPropertyId] = useState('')
  const listing = listings.find((item) => item.id === propertyId) ?? listings[0]
  if (!listing) return null
  const path = '/landlord/availability?property=' + encodeURIComponent(listing.id)
  return (
    <div className="overview-split room-board">
      <section className="overview-panel">
        <div className="lo-heading">
          <h2 className="overview-title">Room status</h2>
          <select className="ui-select" aria-label="Room status by property" value={listing.id}
            onChange={(event) => setPropertyId(event.target.value)}>
            {listings.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </div>
        <div className="room-map">
          {listing.rooms.map((room) => {
            const label = room.name + ' · ' + roomLabel(room)
            return (
              <Link key={room.id} to={path + '#inventory-' + room.id} data-room-tone={roomStatus(room)}
                title={label} aria-label={label}>
                <span>{room.name}</span>
                <small>{roomLabel(room)}</small>
              </Link>
            )
          })}
          {!listing.rooms.length && <span>No rooms yet.</span>}
        </div>
        <div className="lo-heading">
          <div className="room-key">
            {['Available', 'Full', 'Closed'].map((label) => {
              const status = label.toLowerCase()
              const count = listing.rooms.filter((room) => roomStatus(room) === status).length
              return <span key={status} className="room-state" data-room-tone={status}>{count} {label}</span>
            })}
          </div>
          <Link to={path}>Manage rooms <ArrowRight size={15} /></Link>
        </div>
      </section>
      <section className="overview-panel">
        <div className="lo-heading">
          <h2 className="overview-title">Beds</h2>
          <span className="ui-small tw:text-muted">{bedCounts(listing.rooms).total} total</span>
        </div>
        <BedSummary listings={[listing]} requests={requests} />
      </section>
    </div>
  )
}
