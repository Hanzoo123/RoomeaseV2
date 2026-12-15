import { useState } from 'react'
import { CalendarDays, CloudOff } from 'lucide-react'
import { PageSkeleton } from '../../components/ui/feedback'
import { useData } from '../../context/DataContext'
import { useLingering } from '../../hooks/useMotion'
import { dayCount, landlordKpis, landlordQueue } from '../../data/insights'
import { Kpi } from '../../components/dashboard/Kpi'
import { NeedsYou } from '../../components/dashboard/NeedsYou'
import { PropertyCard } from '../../components/dashboard/PropertyCard'
import ReservationDialog from '../../components/reservations/ReservationDialog'
import ReservationsTable from '../../components/reservations/ReservationsTable'
import { EmptyState, SectionHeader, WelcomeBanner } from '../../components/ui'

const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

function replyValue(reply) {
  if (!reply) return '–'
  const days = Math.round(reply.days)
  return days <= 0 ? 'Same day' : plural(days, 'day')
}

export default function LandlordDashboard() {
  const {
    myListings, myListingsReady, myListingsError, reloadMyListings, setReservationStatus, listingById, conversations, publicListings,
    incomingReservations, incomingReservationsReady, incomingReservationsError, reloadIncomingReservations,
  } = useData()
  const [selectedId, setSelectedId] = useState(null)
  const [approvingId, setApprovingId] = useState(null)

  async function approve(reservation) {
    setApprovingId(reservation.id)
    try {
      return await setReservationStatus(reservation, 'Approved')
    } finally {
      setApprovingId(null)
    }
  }

  const listingName = (id, reservation) => listingById(id)?.name ?? reservation?.listingName ?? 'Removed listing'
  const selected = incomingReservations.find((reservation) => reservation.id === selectedId)
  // Keeps the dialog's content on screen while it fades out.
  const [dialog, dialogLeaving] = useLingering(selected)

  if (!myListingsReady || !incomingReservationsReady) return <PageSkeleton />
  if (incomingReservationsError || myListingsError) {
    return <EmptyState icon={CloudOff} title="Dashboard couldn’t be loaded" body={incomingReservationsError || myListingsError}
      action={<button className="ui-button ui-button-primary" onClick={incomingReservationsError ? reloadIncomingReservations : reloadMyListings}>Try again</button>} />
  }

  const { waiting, occupancy, reply, approval } = landlordKpis({ listings: myListings, reservations: incomingReservations })
  const queue = landlordQueue({ reservations: incomingReservations, listings: myListings, conversations, listingById })
  const hasProperties = myListings.some((item) => !item.removed)
  const availability = occupancy
    ? `${plural(occupancy.freeSlots, 'bed')} available across ${plural(occupancy.freeRooms, 'open room')} in live listings.`
    : 'No live rooms yet.'

  return (
    <div className="tw:flex tw:flex-col tw:gap-6">
      <WelcomeBanner
        title={waiting.count ? plural(waiting.count, 'pending request') : 'No pending requests'}
        subtitle={`${availability}${waiting.oldest >= 1 ? ` The oldest request has waited ${dayCount(waiting.oldest)}.` : ''}`}
        actionLabel={waiting.count ? 'Review requests' : hasProperties ? 'Manage rooms' : 'Add listing'}
        actionTo={waiting.count ? '/landlord/reservations' : hasProperties ? '/landlord/availability' : '/landlord/add-listing'}
      />

      <section>
        <SectionHeader title="Up next" subtitle={waiting.count ? 'Oldest requests first. Open a request to message the boarder or decline.' : undefined} />
        <NeedsYou items={queue} onReview={setSelectedId} onApprove={approve} approvingId={approvingId} />
      </section>

      <section>
        <SectionHeader title="Overview" actionLabel="Analytics" actionTo="/landlord/analytics" />
        <div className="ui-grid tw:gutter-4">
          <div className="tw:md:w-1/3">
            <Kpi
              label="Rooms with an open bed"
              value={occupancy?.freeRooms ?? '–'}
              hint={occupancy ? `Out of ${plural(occupancy.totalRooms, 'live room')}` : 'Starts once a listing is live'}
              to="/landlord/availability"
            />
          </div>
          <div className="tw:md:w-1/3">
            <Kpi
              label="Typical reply time"
              value={replyValue(reply)}
              hint={reply ? `Across ${plural(reply.sample, 'answered request')}` : 'Starts once you answer a request'}
              to="/landlord/analytics"
            />
          </div>
          <div className="tw:md:w-1/3">
            <Kpi
              label="Approval rate"
              value={approval ? approval.percent : '–'}
              suffix="%"
              hint={
                approval
                  ? approval.answered >= 5 && approval.percent < 40
                    ? 'Most requests are declined. Check the rent and rules.'
                    : `${approval.approved} of ${plural(approval.answered, 'answered request')} approved`
                  : 'No answered requests yet'
              }
              tone={approval && approval.answered >= 5 && approval.percent < 40 ? 'warn' : undefined}
              to="/landlord/analytics"
            />
          </div>
        </div>
      </section>

      {myListings.length > 0 && (
        <section>
          <SectionHeader title="My Boarding Houses" actionTo="/landlord/listings" />
          <div className="tw:flex tw:flex-col tw:gap-4">
            {myListings.slice(0, 3).map((listing) => (
              <PropertyCard key={listing.id} listing={listing} requests={incomingReservations.filter((item) => item.listingId === listing.id)} peers={publicListings} />
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionHeader title="Recent requests" actionLabel="All requests" actionTo="/landlord/reservations" />
        {incomingReservations.length > 0 ? (
          <ReservationsTable reservations={incomingReservations.slice(0, 5)} listingName={listingName} onView={setSelectedId} approvingId={approvingId} />
        ) : (
          <EmptyState icon={CalendarDays} title="No reservation requests yet" body="Requests from boarders will show up here." />
        )}
      </section>

      {dialog && (
        <ReservationDialog
          leaving={dialogLeaving}
          reservation={dialog}
          listingName={listingName(dialog.listingId, dialog)}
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
