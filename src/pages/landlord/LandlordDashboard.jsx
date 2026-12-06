import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Building2, CalendarDays, Plus } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useLingering } from '../../hooks/useMotion'
import { dayCount, landlordKpis, landlordQueue } from '../../data/insights'
import HouseArt from '../../components/illustrations/HouseArt'
import { Kpi } from '../../components/dashboard/Kpi'
import { NeedsYou } from '../../components/dashboard/NeedsYou'
import { PropertyCard } from '../../components/dashboard/PropertyCard'
import ReservationDialog from '../../components/reservations/ReservationDialog'
import ReservationsTable from '../../components/reservations/ReservationsTable'
import { photo } from '../../components/site/SiteParts'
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
    <div className="d-flex flex-column gap-4">
      <WelcomeBanner title={`Welcome back, ${user.firstName}!`} subtitle={bannerLine(kpis)} art={<HouseArt variant={0} />} image={photo('pages/contact-header')} />

      <div className="row g-3">
        <div className="col-6 col-lg-3">
          <Kpi
            label="Waiting on you"
            value={waiting.count}
            hint={waiting.count ? `Oldest has waited ${dayCount(waiting.oldest)}` : 'Every request is answered'}
            tone={waiting.count ? (waiting.oldest >= 2 ? 'bad' : waiting.oldest >= 1 ? 'warn' : undefined) : 'good'}
            to="/landlord/reservations"
          />
        </div>
        <div className="col-6 col-lg-3">
          <Kpi
            label="Occupancy"
            value={occupancy ? occupancy.percent : '–'}
            suffix="%"
            hint={occupancy ? `${plural(occupancy.freeRooms, 'room')} open, ${plural(occupancy.freeSlots, 'bed')} free` : myListingsReady ? 'Starts once a listing is live' : 'Loading…'}
            tone={occupancy && occupancy.percent < 50 ? 'warn' : undefined}
            to="/landlord/availability"
          />
        </div>
        <div className="col-6 col-lg-3">
          <Kpi
            label="Typical reply time"
            value={replyValue(reply)}
            hint={reply ? `Across ${plural(reply.sample, 'answered request')}` : 'Starts once you answer a request'}
            to="/landlord/analytics"
          />
        </div>
        <div className="col-6 col-lg-3">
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
          <div className="placeholder-glow" aria-busy="true" aria-label="Loading requests">
            <span className="placeholder rounded-4 w-100" style={{ height: '8rem' }} />
          </div>
        ) : (
          <NeedsYou items={queue} onReview={setSelectedId} onApprove={(reservation) => setReservationStatus(reservation, 'Approved')} />
        )}
      </section>

      <section>
        <SectionHeader
          title="My Boarding Houses"
          action={
            <div className="d-flex align-items-center gap-3">
              <Link to="/landlord/add-listing" className="btn btn-sm btn-outline-secondary text-nowrap">
                <Plus size={14} aria-hidden="true" />
                Add listing
              </Link>
              <Link to="/landlord/listings" className="arrow-link">
                View All
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          }
        />
        {!myListingsReady ? (
          <div className="placeholder-glow" aria-busy="true" aria-label="Loading your listings">
            <span className="placeholder rounded-4 w-100" style={{ height: '8rem' }} />
          </div>
        ) : myListings.length > 0 ? (
          <div className="d-flex flex-column gap-3">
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
              <Link to="/landlord/add-listing" className="btn btn-primary">
                Add New Listing
              </Link>
            }
          />
        )}
      </section>

      <section>
        <SectionHeader title="Recent requests" subtitle="Every status, newest first. Trends are on the Analytics page." actionLabel="Analytics" actionTo="/landlord/analytics" />
        {!incomingReservationsReady ? (
          <div className="placeholder-glow" aria-busy="true" aria-label="Loading requests">
            <span className="placeholder rounded-4 w-100" style={{ height: '10rem' }} />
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
