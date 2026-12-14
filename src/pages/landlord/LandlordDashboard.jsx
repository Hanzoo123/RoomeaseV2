import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, CalendarDays } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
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

// One sentence for the banner, from what is actually waiting.
function bannerLine({ waiting }) {
  if (!waiting.count) return 'No requests are waiting on you.'
  return `${plural(waiting.count, 'request is', 'requests are')} waiting on you${waiting.oldest >= 1 ? `. The oldest has waited ${dayCount(waiting.oldest)}.` : '.'}`
}

function replyValue(reply) {
  if (!reply) return '–'
  const days = Math.round(reply.days)
  return days <= 0 ? 'Same day' : plural(days, 'day')
}

export default function LandlordDashboard() {
  const { user } = useAuth()
  const { myListings, myListingsReady, incomingReservations, incomingReservationsReady, setReservationStatus, listingById, conversations, publicListings } = useData()
  const [selectedId, setSelectedId] = useState(null)

  const listingName = (id, reservation) => listingById(id)?.name ?? reservation?.listingName ?? 'Removed listing'
  const selected = incomingReservations.find((reservation) => reservation.id === selectedId)
  // Keeps the dialog's content on screen while it fades out.
  const [dialog, dialogLeaving] = useLingering(selected)

  const live = myListings.filter((listing) => listing.approval === 'Approved' && !listing.removed)
  const kpis = landlordKpis({ listings: live, reservations: incomingReservations })
  const queue = landlordQueue({ reservations: incomingReservations, listings: myListings, conversations, listingById })
  const { waiting, occupancy, reply, approval } = kpis

  return (
    <div className="tw:flex tw:flex-col tw:gap-6">
      <WelcomeBanner
        title={`Welcome back, ${user.firstName}!`}
        subtitle={bannerLine(kpis)}
        actionLabel="Add listing"
        actionTo="/landlord/add-listing"
      />

      <div className="ui-grid tw:gutter-4">
        <div className="tw:w-1/2 tw:lg:w-1/4">
          <Kpi
            label="Waiting on you"
            value={waiting.count}
            hint={waiting.count ? `Oldest has waited ${dayCount(waiting.oldest)}` : 'Every request is answered'}
            tone={waiting.count ? (waiting.oldest >= 2 ? 'bad' : waiting.oldest >= 1 ? 'warn' : undefined) : 'good'}
            to="/landlord/reservations"
          />
        </div>
        <div className="tw:w-1/2 tw:lg:w-1/4">
          <Kpi
            label="Occupancy"
            value={occupancy ? occupancy.percent : '–'}
            suffix="%"
            hint={occupancy ? `${plural(occupancy.freeRooms, 'room')} open, ${plural(occupancy.freeSlots, 'bed')} free` : myListingsReady ? 'Starts once a listing is live' : 'Loading…'}
            tone={occupancy && occupancy.percent < 50 ? 'warn' : undefined}
            to="/landlord/availability"
          />
        </div>
        <div className="tw:w-1/2 tw:lg:w-1/4">
          <Kpi
            label="Typical reply time"
            value={replyValue(reply)}
            hint={reply ? `Across ${plural(reply.sample, 'answered request')}` : 'Starts once you answer a request'}
            to="/landlord/analytics"
          />
        </div>
        <div className="tw:w-1/2 tw:lg:w-1/4">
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

      <section>
        <SectionHeader title="Needs you" subtitle="Oldest request first. Approve here, or open one to decline or message." actionLabel="All requests" actionTo="/landlord/reservations" />
        {!incomingReservationsReady ? (
          <div className="ui-skeleton-group" aria-busy="true" aria-label="Loading requests">
            <span className="ui-skeleton tw:rounded-2xl tw:w-full" style={{ height: '8rem' }} />
          </div>
        ) : (
          <NeedsYou items={queue} onReview={setSelectedId} onApprove={(reservation) => setReservationStatus(reservation, 'Approved')} />
        )}
      </section>

      <section>
        <SectionHeader title="My Boarding Houses" actionTo="/landlord/listings" />
        {!myListingsReady ? (
          <div className="ui-skeleton-group" aria-busy="true" aria-label="Loading your listings">
            <span className="ui-skeleton tw:rounded-2xl tw:w-full" style={{ height: '8rem' }} />
          </div>
        ) : myListings.length > 0 ? (
          <div className="tw:flex tw:flex-col tw:gap-4">
            {myListings.slice(0, 3).map((listing) => (
              <PropertyCard key={listing.id} listing={listing} requests={incomingReservations.filter((item) => item.listingId === listing.id)} peers={publicListings} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Building2}
            title="No listings yet"
            body="Add your first boarding house so boarders can find it."
            action={
              <Link to="/landlord/add-listing" className="ui-button ui-button-primary">
                Add New Listing
              </Link>
            }
          />
        )}
      </section>

      <section>
        <SectionHeader title="Recent requests" subtitle="Every status, newest first. Trends are on the Analytics page." actionLabel="Analytics" actionTo="/landlord/analytics" />
        {!incomingReservationsReady ? (
          <div className="ui-skeleton-group" aria-busy="true" aria-label="Loading requests">
            <span className="ui-skeleton tw:rounded-2xl tw:w-full" style={{ height: '10rem' }} />
          </div>
        ) : incomingReservations.length > 0 ? (
          <ReservationsTable reservations={incomingReservations.slice(0, 5)} listingName={listingName} onView={setSelectedId} />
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
