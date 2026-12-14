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
          <Link to="/landlord/listings" className="ui-button ui-button-primary">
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
    <div className="tw:flex tw:flex-col tw:gap-6">
      <div className="tw:flex tw:flex-col tw:sm:flex-row tw:sm:items-end tw:justify-between tw:gap-4">
        <div>
          <Link to="/landlord/listings" className="tw:inline-flex tw:items-center tw:gap-1 ui-small tw:font-medium ui-link-muted tw:no-underline tw:mb-2">
            <ArrowLeft size={16} aria-hidden="true" />
            My Boarding Houses
          </Link>
          <h1 className="ui-title-4 tw:font-bold tracking-tight tw:mb-0">{listing.name}</h1>
          <p className="tw:flex tw:items-center tw:gap-1 ui-small tw:text-muted tw:mt-1 tw:mb-0">
            <MapPin size={16} className="tw:shrink-0" aria-hidden="true" />
            {listing.address ? `${listing.address}, ` : ''}
            {listing.area}, {listing.city}
          </p>
        </div>
        {!listing.removed && listing.approval !== 'Rejected' && (
          <Link to={`/landlord/listings/${listing.id}/edit`} className="ui-button ui-button-secondary tw:self-start tw:sm:self-end">
            <SquarePen size={16} aria-hidden="true" />
            Edit listing
          </Link>
        )}
      </div>

      <ListingReview listing={listing} />

      <div className="ui-grid tw:gutter-6">
        <div className="tw:lg:w-1/2">
          <PhotoGallery listing={listing} />
        </div>
        <div className="tw:lg:w-1/2">
          <section className="ui-panel tw:h-full">
            <div className="ui-panel-body tw:p-6">
              <p className="ui-small tw:text-muted tw:mb-0">
                <span className="tw:text-[min(1.75rem,1.3rem+0.6vw)] tw:font-bold tw:text-ink">{rentLabel(listing)}</span> / month
              </p>
              <dl className="ui-grid tw:gutter-4 tw:mt-1 tw:mb-0">
                {facts.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="tw:w-1/3">
                    <div className="fact-tile tw:h-full">
                      <Icon size={16} className="tw:text-action" aria-hidden="true" />
                      <dt className="text-xs tw:font-normal tw:text-muted tw:mt-2">{label}</dt>
                      <dd className="ui-small tw:font-semibold tw:mb-0">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
              <h2 className="ui-small tw:font-semibold tw:mt-6 tw:mb-2">Amenities</h2>
              <FeatureList features={listing.amenities} />
              <h2 className="ui-small tw:font-semibold tw:mt-6 tw:mb-1">Description</h2>
              <p className="ui-small tw:mb-0" style={{ lineHeight: 1.7 }}>
                {listing.description || 'No description yet. Add one so boarders know what to expect.'}
              </p>
            </div>
          </section>
        </div>
      </div>

      {listing.rooms?.length > 0 && (
        <section className="ui-panel">
          <div className="ui-panel-body tw:p-6">
            <div className="tw:flex tw:flex-wrap tw:items-baseline tw:justify-between tw:gap-2 tw:mb-4">
              <h2 className="ui-title-5 tw:font-semibold tw:mb-0">Rooms ({listing.rooms.length})</h2>
              {!listing.removed && (
                <Link to="/landlord/availability" className="ui-small tw:font-medium tw:inline-flex tw:items-center tw:gap-1">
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
