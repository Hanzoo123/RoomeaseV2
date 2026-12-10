import { backendFileUrl } from '../../config/api'
import { resizeImage } from '../../data/images'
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
    <div className="input-group input-group-sm" style={{ width: '7.5rem' }}>
      <button type="button" className="btn btn-outline-secondary px-2" onClick={() => onChange(value - 1)} disabled={disabled || value <= min} aria-label={`Decrease ${label}`}>
        <Minus size={16} />
      </button>
      <span className="input-group-text bg-body justify-content-center fw-semibold flex-grow-1" aria-live="polite" aria-label={`${label}: ${value}`}>
        {value}
      </span>
      <button type="button" className="btn btn-outline-secondary px-2" onClick={() => onChange(value + 1)} disabled={disabled || value >= max} aria-label={`Increase ${label}`}>
        <Plus size={16} />
      </button>
    </div>
  )
}

function RoomRow({ listing, room, onChange, disabled, assignments, accountsReady, accountsError }) {
  const toast = useToast()
  const [uploading, setUploading] = useState(false)
  const cover = backendFileUrl(room.coverPath) || room.photos?.[0]
  async function upload(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    if (file.size > 10 * 1024 * 1024) return toast('Choose a photo under 10 MB.', 'error')
    setUploading(true)
    try {
      await onChange({ coverPhoto: await resizeImage(file) })
    } catch {
      toast('The photo could not be read. Choose another image.', 'error')
    } finally {
      setUploading(false)
    }
  }
  const free = freeSlotsOf(room)
  const switchId = `open-${listing.id}-${room.id}`
  return (
    <li className="d-flex flex-wrap align-items-center gap-3 py-3 border-top">
      <div className="flex-grow-1" style={{ minWidth: '10rem' }}>
        <p className="small fw-semibold mb-0">{room.name}</p>
        <p className="text-xs text-body-secondary mb-0">
          {room.type} · {formatPeso(room.rent)} / month · {room.capacity} {room.capacity === 1 ? 'bed' : 'beds'}
        </p>
        {room.availabilityConfirmedAt && (
          <p className="text-xs text-body-secondary mb-0">
            Confirmed <time dateTime={room.availabilityConfirmedAt}>{formatDateTime(room.availabilityConfirmedAt)}</time>
          </p>
        )}
      </div>
      <Link className="btn btn-sm btn-outline-secondary" to={`/landlord/listings/${listing.id}/edit#edit-room-${room.id}`} aria-label={`Edit ${room.name}`}>Edit room</Link>
      <div>
        <p className="text-xs text-body-secondary mb-1">Beds taken</p>
        <Stepper label={`beds taken in ${room.name}`} value={room.slotsTaken} min={0} max={room.capacity} disabled={disabled} onChange={(slotsTaken) => onChange({ slotsTaken })} />
      </div>
      <div style={{ minWidth: '9.5rem' }}>
        <div className="form-check form-switch text-nowrap mb-1">
          <input id={switchId} type="checkbox" role="switch" className="form-check-input" checked={room.isOpen} disabled={disabled} onChange={(event) => onChange({ isOpen: event.target.checked })} />
          <label htmlFor={switchId} className="form-check-label small">
            Taking boarders
          </label>
        </div>
        {free > 0 ? (
          <span className="badge bg-success-subtle text-success-emphasis">
            {free} free {free === 1 ? 'bed' : 'beds'}
          </span>
        ) : (
          <span className="badge bg-secondary-subtle text-secondary-emphasis">{room.isOpen ? 'Full' : 'Closed'}</span>
        )}
      </div>
      <details className="w-100 small">
        <summary>Room photo and approved boarders</summary>
        <div className="d-flex flex-wrap align-items-center gap-3 my-3">
          {cover && <img src={cover} alt={`${room.name} cover`} width="96" height="72" className="rounded object-fit-cover" />}
          <label>{uploading ? 'Uploading…' : cover ? 'Replace room cover' : 'Upload room cover'}
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled || uploading} onChange={upload} className="form-control form-control-sm mt-1" />
          </label>
        </div>
        <h3 className="h6">Approved boarder accounts</h3>
        {accountsError ? <p role="alert">{accountsError}</p> : !accountsReady ? <p>Loading accounts…</p> : assignments.length ? (
          <ul>{assignments.map((item) => <li key={item.id}><strong>{item.boarder}</strong>{item.boarderEmail && ` · ${item.boarderEmail}`} · Requested move-in {item.moveIn || 'unspecified'}</li>)}</ul>
        ) : <p>No approved reservations linked to this room.</p>}
      </details>
    </li>
  )
}

export default function RoomAvailability() {
  const { myListings, myListingsReady, myListingsError, reloadMyListings, updateRoom, confirmAvailability, incomingReservations, incomingReservationsReady, incomingReservationsError } = useData()
  const toast = useToast()
  const [saving, setSaving] = useState({})
  // A removed listing's rooms can't change.
  const listings = myListings.filter((listing) => !listing.removed)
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
            <Link to="/landlord/add-listing" className="btn btn-primary">
              Add New Listing
            </Link>
          }
        />
      ) : (
        <>
          <div className="row g-3 mb-4">
            {[
              ['Total rooms', totals.rooms],
              ['Rooms with a free bed', totals.available],
              ['Free beds', totals.slots],
            ].map(([label, value]) => (
              <div key={label} className="col-4">
                <div className="card h-100">
                  <div className="card-body">
                    <p className="fs-3 fw-bold mb-0">{value}</p>
                    <p className="small text-body-secondary mb-0">{label}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="d-flex flex-column gap-3">
            {listings.map((listing) => {
              const busy = saving[listing.id]
              const beds = listing.rooms.reduce((sum, room) => sum + room.capacity, 0)
              const taken = listing.rooms.reduce((sum, room) => sum + Math.min(room.slotsTaken, room.capacity), 0)
              const percent = beds ? Math.round((taken / beds) * 100) : 0
              return (
                <article key={listing.id} className="card">
                  <div className="card-body">
                    <div className="d-flex align-items-center gap-3">
                      <div className="thumb-square">
                        <ListingImage listing={listing} kind="house" />
                      </div>
                      <div className="flex-grow-1" style={{ minWidth: 0 }}>
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <Link to={`/landlord/listings/${listing.id}`} className="fw-semibold text-reset-link text-truncate">
                            {listing.name}
                          </Link>
                          <Tag>{availabilityOf(listing)}</Tag>
                        </div>
                        <div className="progress mt-2" role="progressbar" aria-label={`${percent}% of beds taken`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                          <div className="progress-bar" style={{ width: `${percent}%` }} />
                        </div>
                        <p className="text-xs text-body-secondary mt-1 mb-0">
                          {taken} of {beds} beds taken · {listing.availableRooms} of {listing.totalRooms} rooms with a free bed
                        </p>
                      </div>
                    </div>
                    <Link className="btn btn-sm btn-outline-primary mt-3" to={`/landlord/listings/${listing.id}/edit#edit-rooms`}>Manage room inventory</Link>
                    {listing.rooms.length > 0 && (
                      <div className="d-flex mt-3">
                        <button type="button" className="btn btn-sm btn-outline-primary" disabled={Boolean(busy)} onClick={() => save(listing, 'confirm', () => confirmAvailability(listing))}>
                          <CheckCircle2 size={16} aria-hidden="true" />
                          {busy === 'confirm' ? 'Confirming…' : 'Confirm availability'}
                        </button>
                      </div>
                    )}
                    <ul className="list-unstyled mt-3 mb-0">
                      {listing.rooms.map((room) => (
                        <RoomRow
                          key={room.id}
                          listing={listing}
                          room={room}
                          assignments={incomingReservations.filter((item) => item.status === 'Approved' && item.roomId === room.id && item.listingId === listing.id)}
                          accountsReady={incomingReservationsReady}
                          accountsError={incomingReservationsError}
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
        </>
      )}
    </div>
  )
}
