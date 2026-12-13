import StatusPage from '../StatusPage'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, DoorOpen, House, MapPin, SquarePen, Users } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useLingering } from '../../hooks/useMotion'
import { rentLabel } from '../../data/mockData'
import LivingHere from '../../components/listings/LivingHere'
import ListingReview from './ListingReview'
import PhotoGallery from '../../components/listings/PhotoGallery'
import { FeatureList } from '../../components/listings/RoomCard'
import ReservationDialog from '../../components/reservations/ReservationDialog'
import ReviewsSection from '../../components/reviews/ReviewsSection'
import ReservationsTable from '../../components/reservations/ReservationsTable'
import { ListingsError } from '../../components/listings/ListingsStatus'
import RoomsTable from '../../components/listings/RoomsTable'
import { EmptyState, SectionHeader } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'

export default function ListingView() {
  const { listingId } = useParams()
  const { myListings, myListingsReady, myListingsError, reloadMyListings, incomingReservations, setReservationStatus } = useData()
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
          <Link to="/landlord/listings" className="btn btn-primary">
            Back to my listings
          </Link>
        }
      />
    )
  }

  const reservations = incomingReservations.filter((item) => item.listingId === listing.id)
  const facts = [
    { icon: House, label: listing.roomTypes?.length > 1 ? 'Room types' : 'Room type', value: (listing.roomTypes ?? [listing.roomType]).join(', ') },
    { icon: DoorOpen, label: 'Rooms available', value: `${listing.availableRooms} of ${listing.totalRooms}` },
    { icon: Users, label: 'Open slots', value: listing.availableSlots },
  ]

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-column flex-sm-row align-items-sm-end justify-content-between gap-3">
        <div>
          <Link to="/landlord/listings" className="d-inline-flex align-items-center gap-1 small fw-medium link-secondary text-decoration-none mb-2">
            <ArrowLeft size={16} aria-hidden="true" />
            My Boarding Houses
          </Link>
          <h1 className="h4 fw-bold tracking-tight mb-0">{listing.name}</h1>
          <p className="d-flex align-items-center gap-1 small text-body-secondary mt-1 mb-0">
            <MapPin size={16} className="flex-shrink-0" aria-hidden="true" />
            {listing.address ? `${listing.address}, ` : ''}
            {listing.area}, {listing.city}
          </p>
        </div>
        {!listing.removed && listing.approval !== 'Rejected' && (
          <Link to={`/landlord/listings/${listing.id}/edit`} className="btn btn-outline-secondary align-self-start align-self-sm-end">
            <SquarePen size={16} aria-hidden="true" />
            Edit listing
          </Link>
        )}
      </div>

      <ListingReview listing={listing} />

      <div className="row g-4">
        <div className="col-lg-6">
          <PhotoGallery listing={listing} />
        </div>
        <div className="col-lg-6">
          <section className="card h-100">
            <div className="card-body p-4">
              <p className="small text-body-secondary mb-0">
                <span className="fs-3 fw-bold text-body">{rentLabel(listing)}</span> / month
              </p>
              <dl className="row g-3 mt-1 mb-0">
                {facts.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="col-4">
                    <div className="fact-tile h-100">
                      <Icon size={16} className="text-primary" aria-hidden="true" />
                      <dt className="text-xs fw-normal text-body-secondary mt-2">{label}</dt>
                      <dd className="small fw-semibold mb-0">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
              <h2 className="small fw-semibold mt-4 mb-2">Amenities</h2>
              <FeatureList features={listing.amenities} />
              <h2 className="small fw-semibold mt-4 mb-1">Description</h2>
              <p className="small mb-0" style={{ lineHeight: 1.7 }}>
                {listing.description || 'No description yet. Add one so boarders know what to expect.'}
              </p>
            </div>
          </section>
        </div>
      </div>

      {listing.rooms?.length > 0 && (
        <section className="card">
          <div className="card-body p-4">
            <div className="d-flex flex-wrap align-items-baseline justify-content-between gap-2 mb-3">
              <h2 className="h5 fw-semibold mb-0">Rooms ({listing.rooms.length})</h2>
              {!listing.removed && (
                <Link to="/landlord/availability" className="small fw-medium d-inline-flex align-items-center gap-1">
                  <CalendarDays size={14} aria-hidden="true" />
                  Update free beds
                </Link>
              )}
            </div>
            <RoomsTable rooms={listing.rooms} showOccupancy />
          </div>
        </section>
      )}

      <LivingHere listing={listing} title="Stay terms" />

      <ReviewsSection listing={listing} landlordMode />

      <section>
        <SectionHeader title={`Reservation requests (${reservations.length})`} actionTo="/landlord/reservations" />
        {reservations.length > 0 ? (
          <ReservationsTable reservations={reservations} listingName={() => listing.name} onView={setSelectedId} />
        ) : (
          <EmptyState icon={Users} title="No requests for this listing yet" body="You’ll be notified when a boarder sends one." />
        )}
      </section>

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
