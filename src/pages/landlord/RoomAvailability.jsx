import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, CheckCircle2, Minus, Plus } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { availabilityOf, formatDateTime, formatPeso } from '../../data/mockData'
import { freeSlotsOf } from '../../data/rooms'
import { ListingsError } from '../../components/listings/ListingsStatus'
import { EmptyState, ListingImage, PageHeader, Tag } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'

function Stepper({ label, value, min, max, onChange, disabled }) {
  return (
    <div className="ui-stepper ui-stepper-small" style={{ width: '7.5rem' }}>
      <button type="button" className="ui-button ui-button-secondary tw:px-2" onClick={() => onChange(value - 1)} disabled={disabled || value <= min} aria-label={`Decrease ${label}`}>
        <Minus size={16} />
      </button>
      <span className="ui-stepper-value tw:bg-surface tw:justify-center tw:font-semibold tw:grow" aria-live="polite" aria-label={`${label}: ${value}`}>
        {value}
      </span>
      <button type="button" className="ui-button ui-button-secondary tw:px-2" onClick={() => onChange(value + 1)} disabled={disabled || value >= max} aria-label={`Increase ${label}`}>
        <Plus size={16} />
      </button>
    </div>
  )
}

function RoomRow({ listing, room, onChange, disabled }) {
  const free = freeSlotsOf(room)
  const switchId = `open-${listing.id}-${room.id}`
  return (
    <li className="tw:flex tw:flex-wrap tw:items-center tw:gap-4 tw:py-4 tw:border-t">
      <div className="tw:grow" style={{ minWidth: '10rem' }}>
        <p className="ui-small tw:font-semibold tw:mb-0">{room.name}</p>
        <p className="text-xs tw:text-muted tw:mb-0">
          {room.type} · {formatPeso(room.rent)} / month · {room.capacity} {room.capacity === 1 ? 'bed' : 'beds'}
        </p>
        {room.availabilityConfirmedAt && (
          <p className="text-xs tw:text-muted tw:mb-0">
            Confirmed <time dateTime={room.availabilityConfirmedAt}>{formatDateTime(room.availabilityConfirmedAt)}</time>
          </p>
        )}
      </div>
      <Link className="ui-button ui-button-small ui-button-secondary" to={`/landlord/listings/${listing.id}/rooms/${room.id}`} aria-label={`Edit ${room.name}`}>Edit room</Link>
      <div>
        <p className="text-xs tw:text-muted tw:mb-1">Beds taken</p>
        <Stepper label={`beds taken in ${room.name}`} value={room.slotsTaken} min={0} max={room.capacity} disabled={disabled} onChange={(slotsTaken) => onChange({ slotsTaken })} />
      </div>
      <div style={{ minWidth: '9.5rem' }}>
        <div className="ui-check ui-switch tw:whitespace-nowrap tw:mb-1">
          <input id={switchId} type="checkbox" role="switch" className="ui-checkbox" checked={room.isOpen} disabled={disabled} onChange={(event) => onChange({ isOpen: event.target.checked })} />
          <label htmlFor={switchId} className="ui-check-label ui-small">
            Taking boarders
          </label>
        </div>
        {free > 0 ? (
          <span className="ui-tag ui-tint-success ui-ink-success">
            {free} free {free === 1 ? 'bed' : 'beds'}
          </span>
        ) : (
          <span className="ui-tag ui-tint-secondary ui-ink-secondary">{room.isOpen ? 'Full' : 'Closed'}</span>
        )}
      </div>
    </li>
  )
}

export default function RoomAvailability() {
  const { myListings, myListingsReady, myListingsError, reloadMyListings, updateRoom, confirmAvailability } = useData()
  const toast = useToast()
  const [saving, setSaving] = useState({})
  // A removed listing's rooms can't change.
  const listings = myListings.filter((listing) => !listing.removed)
  const [page, setPage] = useState(1)
  const allRooms = listings.flatMap((listing) => listing.rooms)
  const pageCount = Math.max(1, Math.ceil(allRooms.length / 5))
  const currentPage = Math.min(page, pageCount)
  const visible = new Set(allRooms.slice((currentPage - 1) * 5, currentPage * 5).map((room) => room.id))
  const totals = listings.reduce(
    (sum, listing) => ({ rooms: sum.rooms + listing.totalRooms, available: sum.available + listing.availableRooms, slots: sum.slots + listing.availableSlots }),
    { rooms: 0, available: 0, slots: 0 },
  )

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

  if (!myListingsReady) return <PageSkeleton />

  return (
    <div>
      <PageHeader title="Manage Rooms" subtitle="Edit room details and pricing, update occupied beds, or pause new requests." />

      {myListingsError ? (
        <ListingsError error={myListingsError} onRetry={reloadMyListings} />
      ) : listings.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No listings to manage"
          body="Add a boarding house first."
          action={
            <Link to="/landlord/add-listing" className="ui-button ui-button-primary">
              Add New Listing
            </Link>
          }
        />
      ) : (
        <>
          <div className="ui-grid tw:gutter-4 tw:mb-6">
            {[
              ['Total rooms', totals.rooms],
              ['Rooms with a free bed', totals.available],
              ['Free beds', totals.slots],
            ].map(([label, value]) => (
              <div key={label} className="tw:w-1/3">
                <div className="ui-panel tw:h-full">
                  <div className="ui-panel-body">
                    <p className="tw:text-[min(1.75rem,1.3rem+0.6vw)] tw:font-bold tw:mb-0">{value}</p>
                    <p className="ui-small tw:text-muted tw:mb-0">{label}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="tw:flex tw:flex-col tw:gap-4">
            {listings.map((listing) => {
              const pageRooms = listing.rooms.filter((room) => visible.has(room.id))
              if (listing.rooms.length && !pageRooms.length) return null
              const busy = saving[listing.id]
              const beds = listing.rooms.reduce((sum, room) => sum + room.capacity, 0)
              const taken = listing.rooms.reduce((sum, room) => sum + Math.min(room.slotsTaken, room.capacity), 0)
              const percent = beds ? Math.round((taken / beds) * 100) : 0
              return (
                <article key={listing.id} className="ui-panel">
                  <div className="ui-panel-body">
                    <div className="tw:flex tw:items-center tw:gap-4">
                      <div className="thumb-square">
                        <ListingImage listing={listing} kind="house" />
                      </div>
                      <div className="tw:grow" style={{ minWidth: 0 }}>
                        <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-2">
                          <Link to={`/landlord/listings/${listing.id}`} className="tw:font-semibold text-reset-link tw:truncate">
                            {listing.name}
                          </Link>
                          <Tag>{availabilityOf(listing)}</Tag>
                        </div>
                        <div className="ui-meter tw:mt-2" role="progressbar" aria-label={`${percent}% of beds taken`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                          <div className="ui-meter-fill" style={{ width: `${percent}%` }} />
                        </div>
                        <p className="text-xs tw:text-muted tw:mt-1 tw:mb-0">
                          {taken} of {beds} beds taken · {listing.availableRooms} of {listing.totalRooms} rooms with a free bed
                        </p>
                      </div>
                    </div>
                    <Link className="ui-button ui-button-small ui-button-outline tw:mt-4" to={`/landlord/listings/${listing.id}/rooms/new`}>Add room</Link>
                    {listing.rooms.length > 0 && (
                      <div className="tw:flex tw:mt-4">
                        <button type="button" className="ui-button ui-button-small ui-button-outline" disabled={Boolean(busy)} onClick={() => save(listing, 'confirm', () => confirmAvailability(listing))}>
                          <CheckCircle2 size={16} aria-hidden="true" />
                          {busy === 'confirm' ? 'Confirming…' : 'Confirm availability'}
                        </button>
                      </div>
                    )}
                    <ul className="tw:list-none tw:pl-0 tw:mt-4 tw:mb-0">
                      {pageRooms.map((room) => (
                        <RoomRow
                          key={room.id}
                          listing={listing}
                          room={room}
                          disabled={Boolean(busy)}
                          onChange={(changes) => save(listing, 'update', () => updateRoom(listing, room.id, changes))}
                        />
                      ))}
                    </ul>
                  </div>
                </article>
              )
            })}
          </div>
          {pageCount > 1 && <nav className="tw:flex tw:items-center tw:justify-center tw:gap-4 tw:mt-6" aria-label="Room pages">
            <button className="ui-button ui-button-secondary" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <span aria-live="polite">Page {currentPage} of {pageCount}</span>
            <button className="ui-button ui-button-secondary" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Next</button>
          </nav>}
        </>
      )}
    </div>
  )
}
