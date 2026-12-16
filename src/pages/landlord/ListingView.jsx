import StatusPage from '../StatusPage'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, DoorOpen, House, Inbox, MapPin, Plus, SquarePen, Star, Users } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useLingering } from '../../hooks/useMotion'
import { rentLabel, formatPeso } from '../../data/mockData'
import LivingHere from '../../components/listings/LivingHere'
import ListingReview from './ListingReview'
import PhotoGallery from '../../components/listings/PhotoGallery'
import { FeatureList } from '../../components/listings/RoomCard'
import ReservationDialog from '../../components/reservations/ReservationDialog'
import ReviewsSection from '../../components/reviews/ReviewsSection'
import ReservationsTable from '../../components/reservations/ReservationsTable'
import { ListingsError } from '../../components/listings/ListingsStatus'
import './property-workspace.css'
import './portfolio.css'
import { formatMoveInAmount, moveInTotal } from '../../data/moveInCosts'
import { freeSlotsOf, MAX_ROOMS } from '../../data/rooms'
import { roomHolds } from './propertyInventory'
import { EmptyState, PageHeader, SectionHeader } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'

function ListingSuggestions({ listing }) {
  if (listing.removed || listing.approval === 'Rejected') return null
  const suggestions = [
    !listing.photos?.length && !listing.photo && ['property-photos', 'Add property photos'],
    !listing.description?.trim() && ['property-info', 'Describe your property'],
    !listing.utilities.length && ['property-bills', 'Clarify utility costs'],
    listing.rooms.some((room) => moveInTotal(room) == null) && ['edit-rooms', 'Set move-in costs'],
  ].filter(Boolean)
  if (!suggestions.length) return null
  return (
    <aside className="portfolio-suggestions">
      <strong>Help boarders plan their stay</strong>
      {suggestions.map(([id, label]) => (
        <Link key={id} to={`/landlord/listings/${listing.id}/edit#${id}`}>
          <Plus size={14} aria-hidden="true" />{label}
        </Link>
      ))}
    </aside>
  )
}

export default function ListingView() {
  const { listingId } = useParams()
  const { myListings, myListingsReady, myListingsError, reloadMyListings, incomingReservations, incomingReservationsReady, incomingReservationsError, reloadIncomingReservations, setReservationStatus } = useData()
  const [selectedId, setSelectedId] = useState(null)
  // Links from the admin panel's notifications use the MySQL id ("/landlord/listings/12").
  const listing = myListings.find((item) => item.id === listingId || String(item.dbId) === listingId)
  const selected = listing && incomingReservations.find((item) => item.id === selectedId && item.listingId === listing.id)
  // Keeps the dialog's content on screen while it fades out.
  const [dialog, dialogLeaving] = useLingering(selected)

  if (!listing) {
    if (!myListingsReady) return <PageSkeleton />
    if (myListingsError) return <ListingsError error={myListingsError} onRetry={reloadMyListings} />
    return (
      <StatusPage status={404} embedded
        heading="Listing not found"
        message="It may have been deleted, or it belongs to another landlord."
        action={
          <Link to="/landlord/listings" className="ui-button ui-button-primary">
            Back to my listings
          </Link>
        }
      />
    )
  }

  const reservations = incomingReservations
    .filter((item) => item.listingId === listing.id)
    .sort((a, b) => Number(b.status === 'Pending') - Number(a.status === 'Pending'))
  const pending = reservations.filter((request) => request.status === 'Pending').length
  const requestsLoaded = incomingReservationsReady && !incomingReservationsError
  const facts = [
    { icon: House, label: listing.roomTypes?.length > 1 ? 'Room types' : 'Room type', value: (listing.roomTypes ?? [listing.roomType]).join(', ') },
    { icon: DoorOpen, label: 'Rooms available', value: `${listing.availableRooms} of ${listing.totalRooms}` },
    { icon: Users, label: 'Available beds', value: listing.rooms.reduce((sum, room) => sum + freeSlotsOf(room), 0) },
  ]

  return (
    <div className="property-workspace portfolio-detail">
      <PageHeader
        title={listing.name}
        back={<Link to="/landlord/listings" className="property-back overview-date">
          <ArrowLeft size={16} aria-hidden="true" />My Boarding Houses
        </Link>}
        subtitle={<><MapPin size={16} aria-hidden="true" /> {[listing.address, listing.area, listing.city].filter(Boolean).join(', ')}</>}
        actions={!listing.removed && listing.approval !== 'Rejected' && (
          <Link to={`/landlord/listings/${listing.id}/edit`} className="ui-button ui-button-primary">
            <SquarePen size={16} aria-hidden="true" />Edit listing
          </Link>
        )}
      />
      <nav className="property-jumps" aria-label="Property sections">
        <Link to="#rooms"><DoorOpen size={16} aria-hidden="true" />Rooms ({listing.rooms.length})</Link>
        <Link to="#requests"><Inbox size={16} aria-hidden="true" />Requests
          {requestsLoaded && pending > 0 && <strong>{pending} pending</strong>}
        </Link>
        <Link to="#terms"><House size={16} aria-hidden="true" />Stay terms</Link>
        <Link to="#reviews"><Star size={16} aria-hidden="true" />Reviews</Link>
      </nav>
      <div className="property-stack">
        <ListingReview listing={listing} />

        <div className="property-overview">
          <PhotoGallery listing={listing} />
          <section className="ui-panel property-pad">
            <p className="ui-small tw:text-muted tw:mb-0">
              {listing.totalRooms && listing.price > 0 ? <><strong className="overview-title tw:text-ink">{rentLabel(listing)}</strong> / month</> : 'Rent to confirm'}
            </p>
            <dl className="property-facts">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label}>
                  <dt><Icon size={16} aria-hidden="true" />{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <h2 className="overview-title tw:mb-3">About the property</h2>
            <p className="ui-small tw:text-muted">{listing.description || 'No description yet. Add one so boarders know what to expect.'}</p>
            <FeatureList features={listing.amenities} />
            <ListingSuggestions listing={listing} />
          </section>
        </div>

        <section id="rooms" tabIndex={-1} className="ui-panel property-pad">
          <SectionHeader title={`Rooms (${listing.rooms.length})`} action={!listing.removed && (
            <div className="portfolio-room-actions">
              {listing.rooms.length > 0 && (
                <Link to={`/landlord/availability?property=${listing.id}`} className="ui-button ui-button-secondary">
                  <CalendarDays size={16} aria-hidden="true" />Manage rooms
                </Link>
              )}
              {listing.rooms.length < MAX_ROOMS ? (
                <Link to={`/landlord/listings/${listing.id}/rooms/new`} className="ui-button ui-button-primary">
                  <Plus size={16} aria-hidden="true" />Add room
                </Link>
              ) : <span className="ui-small">Room limit reached ({MAX_ROOMS})</span>}
            </div>
          )} />
          {!listing.rooms.length && <p className="ui-small tw:text-muted">No rooms listed yet.</p>}
          {listing.rooms.map((room) => {
            const free = freeSlotsOf(room)
            const total = moveInTotal(room)
            const { reserved } = roomHolds(reservations, listing.id, room.id)
            return <div key={room.id} className="property-room">
              <div><strong>{room.name}</strong><span className="tw:block tw:text-muted">{room.type}</span></div>
              <div>{formatPeso(room.rent)} / month
                <span className="tw:block tw:text-muted">{total == null ? 'Move-in total not set' : `${formatMoveInAmount(total)} due at move-in`}</span>
                <span className="tw:block tw:text-muted">
                  {incomingReservationsReady && !incomingReservationsError
                    ? `${Math.max(0, room.slotsTaken - reserved)} occupied · ${reserved} reserved · ${room.capacity} total`
                    : `${room.slotsTaken} of ${room.capacity} beds taken`}
                </span>
              </div>
              <span className="workspace-status" data-state={free ? 'live' : 'full'}>
                {!room.isOpen ? 'Closed' : free ? `${free} free ${free === 1 ? 'bed' : 'beds'}` : 'Full'}
              </span>
              {!listing.removed && <Link className="ui-button ui-button-secondary" to={`/landlord/listings/${listing.id}/rooms/${room.id}`} aria-label={`Edit ${room.name}`}>Edit room</Link>}
            </div>
          })}
        </section>

        <section id="requests" tabIndex={-1}>
          <SectionHeader title={requestsLoaded ? `Reservation requests (${reservations.length})` : 'Reservation requests'} actionLabel="All requests" actionTo="/landlord/reservations" />
          {!incomingReservationsReady ? <PageSkeleton /> : incomingReservationsError ? (
            <EmptyState title="Couldn’t load requests" icon={Users} body={incomingReservationsError}
              action={<button className="ui-button ui-button-primary" onClick={reloadIncomingReservations}>Try again</button>} />
          ) : reservations.length > 0 ? (
            <ReservationsTable reservations={reservations} listingName={() => listing.name} onView={setSelectedId} />
          ) : (
            <EmptyState icon={Users} title="No requests for this listing yet" body="You’ll be notified when a boarder sends one." />
          )}
        </section>

        <LivingHere id="terms" listing={listing} title="Stay terms" />
        <ReviewsSection listing={listing} landlordMode />
      </div>

      {dialog && (
        <ReservationDialog
          leaving={dialogLeaving}
          reservation={dialog}
          listingName={listing.name}
          onClose={() => setSelectedId(null)}
          onDecide={async (status, note) => {
            const result = await setReservationStatus(dialog, status, note)
            if (result.ok) setSelectedId(null)
            return result
          }}
        />
      )}
    </div>
  )
}
