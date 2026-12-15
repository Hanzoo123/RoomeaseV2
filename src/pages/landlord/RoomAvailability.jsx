import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BedDouble, CalendarDays, CalendarCheck, CheckCircle2, DoorClosed, DoorOpen, Minus, Plus, SquarePen } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { formatDateTime, formatPeso } from '../../data/mockData'
import { freeSlotsOf } from '../../data/rooms'
import { Metric } from '../../components/dashboard/Overview'
import { ListingsError } from '../../components/listings/ListingsStatus'
import { listingStatus } from '../../components/listings/ListingStatus'
import { EmptyState, ListingImage, PageHeader } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'
import { bedCounts } from './landlordOverview'
import { roomHolds } from './propertyInventory'
import './property-workspace.css'

function RoomRow({ listing, room, holds, onChange, disabled }) {
  const free = freeSlotsOf(room)
  const switchId = `open-${listing.id}-${room.id}`
  const occupied = Math.max(0, room.slotsTaken - holds.reserved)
  return (
    <li className="inventory-row">
      <div>
        <div className="tw:flex tw:gap-2 tw:items-center tw:flex-wrap">
          <h3 className="tw:text-base tw:font-semibold tw:m-0">{room.name}</h3>
          <span className="workspace-status" data-state={free ? 'live' : 'full'}>
            {!room.isOpen ? 'Closed' : free ? `${free} free ${free === 1 ? 'bed' : 'beds'}` : 'Full'}
          </span>
        </div>
        <p className="ui-small tw:mb-1 tw:mt-1">{room.type} · {formatPeso(room.rent)} / month</p>
        <p className="text-xs tw:text-muted tw:mb-0">
          {room.capacity} {room.capacity === 1 ? 'bed' : 'beds'} · {occupied} occupied · {holds.reserved} reserved
        </p>
        {room.availabilityConfirmedAt && (
          <p className="text-xs tw:text-muted tw:mb-0">
            Confirmed <time dateTime={room.availabilityConfirmedAt}>{formatDateTime(room.availabilityConfirmedAt)}</time>
          </p>
        )}
      </div>
      <div>
        <p className="text-xs tw:text-muted tw:mb-1">Beds taken</p>
        <div className="inventory-stepper">
          <button type="button" disabled={disabled || room.slotsTaken <= holds.held}
            aria-label={`Decrease beds taken in ${room.name}`} onClick={() => onChange({ slotsTaken: room.slotsTaken - 1 })}>
            <Minus size={16} aria-hidden="true" />
          </button>
          <span aria-live="polite" aria-label={`Beds taken in ${room.name}: ${room.slotsTaken}`}>{room.slotsTaken}</span>
          <button type="button" disabled={disabled || room.slotsTaken >= room.capacity}
            aria-label={`Increase beds taken in ${room.name}`} onClick={() => onChange({ slotsTaken: room.slotsTaken + 1 })}>
            <Plus size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="ui-check ui-switch">
        <input id={switchId} type="checkbox" role="switch" className="ui-checkbox" checked={room.isOpen} disabled={disabled}
          onChange={(event) => onChange({ isOpen: event.target.checked })} />
        <label htmlFor={switchId} className="ui-check-label ui-small">
          Taking boarders<span className="tw:sr-only"> in {room.name}</span>
        </label>
      </div>
      <Link className="ui-button ui-button-secondary" to={`/landlord/listings/${listing.id}/rooms/${room.id}`} aria-label={`Edit ${room.name}`}>
        <SquarePen size={15} aria-hidden="true" />Edit room
      </Link>
    </li>
  )
}

export default function RoomAvailability() {
  const { myListings, myListingsReady, myListingsError, reloadMyListings, updateRoom, confirmAvailability,
    incomingReservations, incomingReservationsReady, incomingReservationsError, reloadIncomingReservations } = useData()
  const toast = useToast()
  const [saving, setSaving] = useState({})
  const [params, setParams] = useSearchParams()
  const listings = myListings.filter((listing) => !listing.removed)
  const selected = listings.find((item) => item.id === params.get('property'))
  const shown = selected ? [selected] : listings
  const rooms = shown.flatMap((listing) => listing.rooms)
  const beds = bedCounts(rooms)
  const reserved = shown.reduce((count, listing) => count + listing.rooms.reduce((n, room) =>
    n + roomHolds(incomingReservations, listing.id, room.id).reserved, 0), 0)
  const pageCount = Math.max(1, Math.ceil(rooms.length / 5))
  const page = Math.min(pageCount, Math.max(1, parseInt(params.get('page'), 10) || 1))
  const visible = new Set(rooms.slice((page - 1) * 5, page * 5))
  function changePage(next) {
    setParams({ ...(selected && { property: selected.id }), page: String(next) })
    document.getElementById('property-rooms')?.scrollIntoView()
  }

  async function save(listing, action, work) {
    setSaving((current) => ({ ...current, [listing.id]: action }))
    try {
      const result = await work()
      if (!result.ok) toast(result.error, 'error')
      else if (action === 'confirm') toast('Availability confirmed.')
    } finally {
      setSaving((current) => ({ ...current, [listing.id]: null }))
    }
  }

  if (!myListingsReady || !incomingReservationsReady) return <PageSkeleton />
  return (
    <div className="property-workspace">
      <PageHeader title="Manage Rooms" icon={CalendarDays} eyebrow="Room inventory"
        subtitle="Beds taken include occupied beds and reservations. Closing a room pauses new requests."
        actions={listings.length > 1 && (
          <select className="ui-select" aria-label="Filter rooms by property" value={selected?.id ?? ''}
            onChange={(event) => setParams(event.target.value ? { property: event.target.value } : {})}>
            <option value="">All boarding houses</option>
            {listings.map((listing) => <option key={listing.id} value={listing.id}>{listing.name}</option>)}
          </select>
        )}
      />
      {myListingsError ? (
        <ListingsError error={myListingsError} onRetry={reloadMyListings} />
      ) : incomingReservationsError ? (
        <EmptyState icon={CalendarDays} title="Couldn’t load bed reservations" body={incomingReservationsError}
          action={<button className="ui-button ui-button-primary" onClick={reloadIncomingReservations}>Try again</button>} />
      ) : listings.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No listings to manage" body="Choose Add listing above to create your first boarding house." />
      ) : (
        <>
          <div className="overview-metrics">
            <Metric icon={BedDouble} label="Occupied" value={Math.max(0, beds.taken - reserved)} hint="Beds in use" />
            <Metric icon={CalendarCheck} label="Reserved" value={reserved} hint="Awaiting arrival" />
            <Metric icon={DoorOpen} label="Available" value={beds.open} hint="Free beds in open rooms" />
            <Metric icon={DoorClosed} label="Closed" value={beds.closed} hint="Empty beds on pause" />
          </div>
          <div className="property-stack" id="property-rooms">
            {shown.map((listing) => {
              const pageRooms = listing.rooms.filter((room) => visible.has(room))
              if (listing.rooms.length && !pageRooms.length) return null
              const busy = saving[listing.id]
              const { taken, total, percent } = bedCounts(listing.rooms)
              const status = listingStatus(listing)
              return (
                <article key={listing.id} className="overview-panel inventory-property">
                  <header>
                    <div className="thumb-square"><ListingImage listing={listing} kind="house" /></div>
                    <div className="tw:grow tw:min-w-0">
                      <h2 className="overview-title"><Link to={`/landlord/listings/${listing.id}`} className="text-reset-link">{listing.name}</Link></h2>
                      <p className="text-xs tw:text-muted tw:mt-1 tw:mb-0">
                        {taken} of {total} beds taken · {listing.availableRooms} of {listing.totalRooms} rooms with a free bed
                      </p>
                      <div className="ui-meter tw:mt-2" role="progressbar" aria-label="Beds taken" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                        <div className="ui-meter-fill" style={{ width: percent + '%' }} />
                      </div>
                    </div>
                    <span className="workspace-status" data-state={status.key}>{status.label}</span>
                    <div className="inventory-actions">
                      {listing.rooms.length > 0 && (
                        <button type="button" className="ui-button ui-button-secondary" disabled={Boolean(busy)} onClick={() => save(listing, 'confirm', () => confirmAvailability(listing))}>
                          <CheckCircle2 size={16} aria-hidden="true" />
                          {busy === 'confirm' ? 'Confirming…' : 'Confirm availability'}
                        </button>
                      )}
                      <Link className="ui-button ui-button-primary" to={`/landlord/listings/${listing.id}/rooms/new`}><Plus size={16} aria-hidden="true" />Add room</Link>
                    </div>
                  </header>
                  <ul className="tw:list-none tw:pl-0 tw:mt-5 tw:mb-0">
                    {pageRooms.map((room) => (
                      <RoomRow key={room.id} listing={listing} room={room} holds={roomHolds(incomingReservations, listing.id, room.id)}
                        disabled={Boolean(busy)} onChange={(changes) => save(listing, 'update', () => updateRoom(listing, room.id, changes))} />
                    ))}
                  </ul>
                </article>
              )
            })}
          </div>
          {pageCount > 1 && <nav className="tw:flex tw:flex-wrap tw:items-center tw:justify-center tw:gap-3 tw:mt-6 ui-small" aria-label="Room pages">
            <button className="ui-button ui-button-secondary" disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</button>
            <span aria-live="polite">Page {page} of {pageCount}</span>
            <button className="ui-button ui-button-secondary" disabled={page === pageCount} onClick={() => changePage(page + 1)}>Next</button>
          </nav>}
        </>
      )}
    </div>
  )
}
