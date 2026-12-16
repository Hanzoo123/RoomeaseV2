import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { BedDouble, CalendarDays, CheckCircle2, LayoutGrid, List, Minus, Plus, Search, SquarePen, X } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { formatDateTime, formatPeso } from '../../data/mockData'
import { backendFileUrl } from '../../config/api'
import { freeSlotsOf, MAX_ROOMS } from '../../data/rooms'
import { BedSummary, RoomGrid } from './RoomBoard'
import { ListingsError } from '../../components/listings/ListingsStatus'
import { listingStatus } from '../../components/listings/ListingStatus'
import { EmptyState, ListingImage, Modal, PageHeader } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'
import { bedCounts } from './landlordOverview'
import { INVENTORY_PAGE_SIZE as pageSize, roomHolds, roomStatus } from './propertyInventory'
import './property-workspace.css'
import './room-inventory.css'

const options = { all: 'All rooms', available: 'Available', full: 'Full', closed: 'Closed' }

function RoomRow({ listing, room, holds, onChange, disabled, quick = false }) {
  const { search, key, hash } = useLocation()
  const free = freeSlotsOf(room)
  const [failedPhoto, setFailedPhoto] = useState(null)
  const photo = room.gallery?.[0] ? backendFileUrl(room.gallery[0].path) : room.photos?.[0]
  const switchId = `open-${listing.id}-${room.id}`
  const occupied = Math.max(0, room.slotsTaken - holds.reserved)
  return (
    <li id={quick ? undefined : `inventory-${room.id}`} className="inventory-row" aria-current={hash === `#inventory-${room.id}` ? 'location' : undefined}>
      <div className="room-identity">
        <div className="room-thumb">
          {photo && photo !== failedPhoto
            ? <img src={photo} alt="" loading="lazy" onError={() => setFailedPhoto(photo)} />
            : <BedDouble size={22} aria-hidden="true" />}
        </div>
        <div>
          <div className="tw:flex tw:gap-2 tw:items-center tw:flex-wrap">
            <h3 className="tw:text-base tw:font-semibold tw:m-0">{room.name}</h3>
            <span className="workspace-status" data-state={free ? 'live' : room.isOpen ? 'full' : 'review'}>
              {!room.isOpen ? 'Closed' : free ? `${free} free ${free === 1 ? 'bed' : 'beds'}` : 'Full'}
            </span>
          </div>
          <p className="ui-small tw:mb-1 tw:mt-1">{room.type} · <strong>{formatPeso(room.rent)}</strong> / month</p>
          <p className="text-xs tw:text-muted tw:mb-0">
            {room.capacity} {room.capacity === 1 ? 'bed' : 'beds'} · {occupied} occupied · {holds.reserved} reserved
          </p>
          {holds.held > 0 && <p className="room-lock">{holds.held} linked to approved stays</p>}
          {room.availabilityConfirmedAt && (
            <p className="text-xs tw:text-muted tw:mb-0">
              Confirmed <time dateTime={room.availabilityConfirmedAt}>{formatDateTime(room.availabilityConfirmedAt)}</time>
            </p>
          )}
        </div>
      </div>
      <div className="room-taken">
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
      <Link className="ui-button ui-button-secondary" state={{ inventorySearch: search, inventoryKey: key }}
        to={`/landlord/listings/${listing.id}/rooms/${room.id}`} aria-label={`Edit ${room.name}`}>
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
  const [active, setActive] = useState(null)
  const grid = params.get('view') !== 'list'
  const listings = myListings.filter((listing) => !listing.removed)
  const selected = listings.find((item) => item.id === params.get('property'))
  const shown = selected ? [selected] : listings
  const activeListing = shown.find((listing) => listing.id === active?.listingId)
  const activeRoom = activeListing?.rooms.find((room) => room.id === active.roomId)
  const status = Object.hasOwn(options, params.get('status')) ? params.get('status') : 'all'
  const query = params.get('search') || ''
  const term = query.trim().toLowerCase()
  const matches = shown.flatMap((listing) => listing.rooms.filter((room) =>
    !term || [room.name, room.type, listing.name].some((name) => name.toLowerCase().includes(term))))
  const filtered = status === 'all' ? matches : matches.filter((room) => roomStatus(room) === status)
  const pageCount = grid ? 1 : Math.max(1, Math.ceil(filtered.length / pageSize))
  const page = Math.min(pageCount, Math.max(1, parseInt(params.get('page'), 10) || 1))
  const visible = new Set(grid ? filtered : filtered.slice((page - 1) * pageSize, page * pageSize))
  const narrowed = Boolean(term || status !== 'all')
  function filter(changes) {
    const next = new URLSearchParams(params)
    next.delete('page')
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    setParams(next, { replace: true, flushSync: true })
  }

  function changePage(next) {
    filter({ page: next })
    const list = document.getElementById('property-rooms')
    list.focus({ preventScroll: true })
    list.scrollIntoView()
  }

  async function save(listing, action, work) {
    setSaving((current) => ({ ...current, [listing.id]: action }))
    try {
      const result = await work()
      if (!result.ok) toast(result.error, 'error')
      else if (action === 'confirm') toast(`Availability confirmed for all rooms at ${listing.name}.`)
      else if (narrowed) toast('Room updated. Filters reapplied.')
    } finally {
      setSaving((current) => ({ ...current, [listing.id]: null }))
    }
  }

  function controls(listing, room, quick = false) {
    return (
      <RoomRow key={room.id} listing={listing} room={room} quick={quick}
        holds={roomHolds(incomingReservations, listing.id, room.id)} disabled={Boolean(saving[listing.id])}
        onChange={(changes) => save(listing, 'update', () => updateRoom(listing, room.id, changes))} />
    )
  }

  if (!myListingsReady || !incomingReservationsReady) return <PageSkeleton />
  return (
    <div className="property-workspace room-inventory">
      <PageHeader title="Manage Rooms" icon={CalendarDays} eyebrow="Room inventory"
        subtitle={grid ? 'Select a room to update beds and availability.' : 'Adjust beds taken for walk-ins. Use Edit room to record arrivals and departures.'}
        actions={listings.length > 0 && (
          <div className="room-views" role="group" aria-label="Room layout">
            <button type="button" aria-pressed={grid} onClick={() => filter({ view: '' })}><LayoutGrid size={16} /><span>Grid</span></button>
            <button type="button" aria-pressed={!grid} onClick={() => filter({ view: 'list' })}><List size={16} /><span>List</span></button>
          </div>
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
          {listings.length > 1 && listings.length <= 4 && (
            <div className="property-switch" role="group" aria-label="Properties">
              <button type="button" aria-pressed={!selected} onClick={() => filter({ property: '' })}>All properties</button>
              {listings.map((listing) => (
                <button key={listing.id} type="button" aria-pressed={selected === listing}
                  onClick={() => filter({ property: listing.id })}>{listing.name}</button>
              ))}
            </div>
          )}
          {listings.length > 1 && (
            <select className="ui-select property-picker" aria-label="Filter rooms by property" value={selected?.id ?? ''}
              onChange={(event) => filter({ property: event.target.value })}>
              <option value="">All properties</option>
              {listings.map((listing) => <option key={listing.id} value={listing.id}>{listing.name}</option>)}
            </select>
          )}
          <BedSummary listings={shown} requests={incomingReservations} />
          <div className="inventory-tools">
            <div className="room-find">
              <Search size={17} aria-hidden="true" />
              <input type="search" className="ui-field" value={query} placeholder="Search rooms"
                aria-label="Search rooms" onChange={(event) => filter({ search: event.target.value })} />
            </div>
            <select className="ui-select room-filter" aria-label="Room status" value={status}
              onChange={(event) => filter({ status: event.target.value === 'all' ? '' : event.target.value })}>
              {Object.entries(options).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <div className="room-chips" role="group" aria-label="Room availability">
              {Object.entries(options).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={status === value} onClick={() => filter({ status: value === 'all' ? '' : value })}>
                  {label} <span>{value === 'all' ? matches.length : matches.filter((room) => roomStatus(room) === value).length}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="room-tally">
            <span role="status">
              {!grid && filtered.length ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, filtered.length)} of ` : ''}
              {filtered.length} {filtered.length === 1 ? 'room' : 'rooms'}
            </span>
            {narrowed && <button type="button" onClick={() => filter({ search: '', status: '' })}><X size={14} aria-hidden="true" />Clear filters</button>}
          </div>
          <div className="property-stack" id="property-rooms" tabIndex={-1}>
            {!filtered.length && narrowed && <EmptyState icon={Search} title="No rooms match" body="Try another name or clear the room filters." />}
            {shown.map((listing) => {
              const pageRooms = listing.rooms.filter((room) => visible.has(room))
              if ((listing.rooms.length || narrowed) && !pageRooms.length) return null
              const busy = saving[listing.id]
              const { taken, total, percent } = bedCounts(listing.rooms)
              const status = listingStatus(listing)
              return (
                <article key={listing.id} className="overview-panel inventory-property">
                  <header>
                    <div className="thumb-square"><ListingImage listing={listing} kind="house" /></div>
                    <div className="tw:grow tw:min-w-0">
                      <div className="tw:flex tw:flex-wrap tw:gap-2 tw:items-center">
                        <h2 className="overview-title"><Link to={`/landlord/listings/${listing.id}`} className="text-reset-link">{listing.name}</Link></h2>
                        <span className="workspace-status" data-state={status.key}>{status.label}</span>
                      </div>
                      <p className="text-xs tw:text-muted tw:mt-1 tw:mb-0">
                        {taken} of {total} beds taken · {listing.availableRooms} of {listing.totalRooms} rooms with a free bed
                      </p>
                      <div className="ui-meter tw:mt-2" role="progressbar" aria-label="Beds taken" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                        <div className="ui-meter-fill" style={{ width: percent + '%' }} />
                      </div>
                    </div>
                    <div className="inventory-actions">
                      {listing.rooms.length > 0 && (
                        <button type="button" className="ui-button ui-button-secondary" disabled={Boolean(busy)} onClick={() => save(listing, 'confirm', () => confirmAvailability(listing))}>
                          <CheckCircle2 size={16} aria-hidden="true" />
                          {busy === 'confirm' ? 'Confirming…' : 'Confirm availability'}
                        </button>
                      )}
                      {listing.rooms.length < MAX_ROOMS
                        ? <Link className="ui-button ui-button-primary" state={{ inventorySearch: params.toString() }}
                            to={`/landlord/listings/${listing.id}/rooms/new`}><Plus size={16} aria-hidden="true" />Add room</Link>
                        : <span className="ui-small">Room limit reached ({MAX_ROOMS})</span>}
                    </div>
                  </header>
                  {listing.rooms.length > 0 && (!grid || pageRooms.length !== listing.rooms.length) && (
                    <p className="room-scope">
                      {pageRooms.length !== listing.rooms.length && <strong>Confirmation applies to all {listing.rooms.length} rooms. </strong>}
                      {!grid && 'Turning off Taking boarders pauses new requests and keeps current stays.'}
                    </p>
                  )}
                  {grid ? (
                    <RoomGrid listing={listing} rooms={pageRooms}
                      onOpen={(room) => setActive({ listingId: listing.id, roomId: room.id })} />
                  ) : (
                    <ul className="tw:list-none tw:pl-0 tw:my-0">
                      {pageRooms.map((room) => controls(listing, room))}
                    </ul>
                  )}
                </article>
              )
            })}
          </div>
          {activeRoom && (
            <Modal title={activeListing.name} onClose={() => setActive(null)}>
              <div className="property-workspace room-quick">
                <ul className="tw:list-none tw:p-0 tw:m-0">{controls(activeListing, activeRoom, true)}</ul>
                <p className="room-scope">Changes save automatically. Turning off Taking boarders pauses new requests and keeps current stays.</p>
              </div>
            </Modal>
          )}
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
