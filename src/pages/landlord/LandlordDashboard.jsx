import FloatingSelect from '../../components/ui/FloatingSelect'
import OverviewFilters from '../../components/dashboard/OverviewFilters'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BedDouble, Building2, Camera, Clock3, Eye, CalendarDays, MapPin, MessageSquare, SquarePen } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useLingering } from '../../hooks/useMotion'
import { dayCount, landlordKpis, landlordQueue, propertyCheck, sinceText } from '../../data/insights'
import { formatMoveInAmount } from '../../data/moveInCosts'
import { manilaDate } from '../../data/reservations'
import { formatDate, rentLabel } from '../../data/mockData'
import { Greeting, Metric, ProgressRing } from '../../components/dashboard/Overview'
import { NeedsYou } from '../../components/dashboard/NeedsYou'
import ListingStatus from '../../components/listings/ListingStatus'
import { ListingsError } from '../../components/listings/ListingsStatus'
import ReservationDialog from '../../components/reservations/ReservationDialog'
import { EmptyState, ListingImage, StatusPill } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'
import { RoomBoard } from './RoomBoard'
import ReservationTrends from './ReservationTrends'
import { bedCounts, trackedRent } from './landlordOverview'
import './landlord-overview.css'

const plural = (count, one, many = one + 's') => count + ' ' + (count === 1 ? one : many)

function Occupancy({ beds, oldest, onReview, approvingId }) {
  return (
    <section className="overview-dark lo-occupancy">
      <h2 className="overview-title">Bed occupancy</h2>
      <p>{beds.total ? beds.taken + ' of ' + beds.total + ' beds taken at live properties, including reservations.' : 'Add rooms to a live listing to see occupancy.'}</p>
      <div className="lo-bed-stats">
        <ProgressRing percent={beds.percent} />
        <div>
          <strong>{beds.taken}</strong>Taken
          <strong>{beds.open}</strong>Available
          {beds.closed > 0 && <><strong>{beds.closed}</strong>Closed</>}
        </div>
      </div>
      <div className="lo-oldest">
        <Clock3 size={18} aria-hidden="true" />
        <div>{oldest ? <><b>Oldest request</b><br />{oldest.boarder} asked {sinceText(oldest.date)}</> : 'No requests waiting for a reply.'}</div>
      </div>
      {oldest ? (
        <button className="lo-cta" disabled={approvingId === oldest.id} onClick={() => onReview(oldest.id)}>View request <ArrowRight size={15} /></button>
      ) : (
        <Link className="lo-cta" to="/landlord/availability">Manage rooms <ArrowRight size={15} /></Link>
      )}
    </section>
  )
}

function RequestList({ requests, listingName, onReview, approval, approvingId }) {
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()
  const visible = requests.filter((r) => (filter === 'All' || r.status === filter) &&
    (!term || [r.boarder, r.roomName, r.roomType, listingName(r)].some((name) => name?.toLowerCase().includes(term)))).slice(0, 5)
  return (
    <section className="overview-panel lo-requests">
      <div className="lo-heading">
        <h2 className="overview-title">Reservation requests</h2>
        <OverviewFilters label="Filter recent requests" value={filter}>
          {['All', 'Pending', 'Approved'].map((item) => (
            <button key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>
          ))}
        </OverviewFilters>
      </div>
      <input className="ui-field" type="search" aria-label="Search reservation requests"
        placeholder="Search boarder, room or property" value={query} onChange={(event) => setQuery(event.target.value)} />
      {visible.length ? (
        <div className="lo-rows" key={filter}>
          <div className="lo-row" aria-hidden="true"><span>Boarder</span><span>Room</span><span>Move-in</span><span>Status</span></div>
          {visible.map((r) => (
            <button key={r.id} className="lo-row" disabled={approvingId === r.id}
              aria-description={[listingName(r), r.roomName || r.roomType, r.moveIn && formatDate(r.moveIn), r.status].filter(Boolean).join(', ')}
              aria-label={'View request from ' + r.boarder} onClick={() => onReview(r.id)}>
              <span><b>{r.boarder}</b><span>{listingName(r)}</span></span>
              <span>{r.roomName || r.roomType}</span>
              <span><span>Move-in </span>{r.moveIn ? formatDate(r.moveIn) : '—'}</span>
              <StatusPill status={r.status} />
            </button>
          ))}
        </div>
      ) : <p role="status">{term ? 'No matching requests.' : filter === 'All' ? 'No requests yet.' : 'No ' + filter.toLowerCase() + ' requests.'}</p>}
      <div className="lo-heading">
        <span>{approval ? approval.percent + '% approved · ' + approval.approved + ' of ' + approval.answered + ' answered' : 'No answered requests yet'}</span>
        <Link to="/landlord/reservations">All requests <ArrowRight size={15} /></Link>
      </div>
    </section>
  )
}

function RentOverview({ requests, listingName }) {
  const [filter, setFilter] = useState('')
  const stays = trackedRent(requests).filter((r) => !filter || r.stayStatus === filter)
  const total = stays.reduce((sum, r) => sum + r.rent, 0)
  const movedIn = stays.filter((r) => r.stayStatus === 'moved_in')
  const residentRent = movedIn.reduce((sum, r) => sum + r.rent, 0)
  return (
    <section className="overview-panel lo-rent">
      <div className="lo-heading">
        <h2 className="overview-title">Estimated monthly rent</h2>
        <FloatingSelect label="Stay status" value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="">All stays</option>
          <option value="moved_in">Moved in</option>
          <option value="reserved">Reserved</option>
        </FloatingSelect>
      </div>
      {stays.length === 0 ? (
        <p role="status">{filter ? 'No stays with rent match this filter.' : 'Estimates appear when a reserved or occupied bed has a known rent.'}</p>
      ) : (
        <>
          <strong role="status" className="lo-value">{formatMoveInAmount(total)}</strong>
          <p>Estimated from {plural(stays.length, 'tracked stay')} with known rent. Payments are handled separately.</p>
          <div className="lo-bar" aria-hidden="true"><span style={{ width: total ? (100 * residentRent / total) + '%' : 0 }} /></div>
          <div className="lo-rent-split">
            <span>{movedIn.length} moved in<strong>{formatMoveInAmount(residentRent)}</strong></span>
            <span>{stays.length - movedIn.length} reserved<strong>{formatMoveInAmount(total - residentRent)}</strong></span>
          </div>
          <details>
            <summary>View breakdown</summary>
            {stays.map((r) => (
              <div key={r.id} className="lo-heading">
                <span>{listingName(r)} · {r.roomName || r.roomType}<br />{r.boarder}</span>
                <b>{formatMoveInAmount(r.rent)}</b>
              </div>
            ))}
          </details>
        </>
      )}
    </section>
  )
}

function ListingCard({ listing, requests, peers }) {
  const path = '/landlord/listings/' + listing.id
  const live = listing.approval === 'Approved' && !listing.removed
  const beds = bedCounts(listing.rooms)
  const waiting = requests.filter((r) => r.status === 'Pending').length
  const needsPhoto = live && !listing.photos?.length
  const check = !listing.removed && propertyCheck({ listing, requests: requests.length, peers })
  return (
    <article className="overview-panel lo-property">
      <Link className="lo-identity" to={path}>
        <div className="lo-cover" aria-hidden="true">
          <ListingImage listing={listing} kind="house" />
        </div>
        <div>
          <strong>{listing.name}</strong>
          <span className="lo-area"><MapPin size={14} aria-hidden="true" />{listing.area}</span>
          <span className="lo-price">{rentLabel(listing)} <small>/ month</small></span>
        </div>
      </Link>
      {live ? (
        <>
          <div className="lo-capacity">
            <span>{beds.taken} of {beds.total} beds taken</span>
            <span className="workspace-status" data-state={beds.open ? 'live' : 'full'}>{plural(beds.open, 'bed')} open</span>
          </div>
          <div className="lo-bar"><span style={{ width: beds.percent + '%' }} /></div>
          <div className="lo-activity">
            <span><Eye size={15} aria-hidden="true" />{plural(listing.views, 'view')}</span>
            <span><CalendarDays size={15} aria-hidden="true" />{plural(requests.length, 'request')}</span>
          </div>
          {waiting > 0 && <Link to="/landlord/reservations">{waiting} waiting on you</Link>}
        </>
      ) : <div className="lo-capacity"><ListingStatus listing={listing} /></div>}
      {check && !needsPhoto && <p>{check.text}</p>}
      <div className="lo-heading">
        {!listing.removed && (
          <Link to={path + '/edit'}>
            {needsPhoto ? <Camera size={16} aria-hidden="true" /> : <SquarePen size={15} aria-hidden="true" />}
            {check?.action?.label || 'Edit listing'}
          </Link>
        )}
        <Link to={path}>View listing <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>
    </article>
  )
}

export default function LandlordDashboard() {
  const { myListings, myListingsReady, myListingsError, reloadMyListings, incomingReservations: requests, incomingReservationsReady,
    incomingReservationsError, reloadIncomingReservations, setReservationStatus, listingById, conversations, publicListings } = useData()
  const [approvingId, setApprovingId] = useState(null)
  async function approve(reservation) {
    setApprovingId(reservation.id)
    try {
      return await setReservationStatus(reservation, 'Approved')
    } finally {
      setApprovingId(null)
    }
  }
  const [selectedId, setSelectedId] = useState(null)
  const selected = requests.find((request) => request.id === selectedId)
  const [dialog, dialogLeaving] = useLingering(selected)

  if (!myListingsReady || !incomingReservationsReady) return <PageSkeleton />
  if (myListingsError) return <ListingsError error={myListingsError} onRetry={reloadMyListings} />
  if (incomingReservationsError) return (
    <EmptyState icon={Clock3} title="Requests couldn’t be loaded" body={incomingReservationsError}
      action={<button className="ui-button ui-button-primary" onClick={reloadIncomingReservations}>Try again</button>} />
  )

  const listingName = (r) => listingById(r.listingId)?.name ?? r.listingName ?? 'Removed listing'
  const live = myListings.filter((listing) => listing.approval === 'Approved' && !listing.removed)
  const beds = bedCounts(live.flatMap((listing) => listing.rooms))
  const { waiting, occupancy, reply, approval } = landlordKpis({ listings: live, reservations: requests })
  const queue = landlordQueue({ reservations: requests, listings: myListings, conversations, listingById })
  const today = manilaDate()
  const next = requests.filter((r) => r.status === 'Approved' && r.stayStatus === 'reserved' &&
    r.moveIn >= today).sort((a, b) => a.moveIn.localeCompare(b.moveIn))[0]
  const subtitle = waiting.count ? plural(waiting.count, 'request needs', 'requests need') + ' a reply.' : 'No requests are waiting on you.'

  return (
    <div className="overview lo-dashboard">
      <Greeting subtitle={next ? subtitle + ' Your next move-in is on ' + formatDate(next.moveIn) + '.' : subtitle} section="Requests" />

      <div className="overview-metrics">
        <Metric label="Live listings" value={live.length} icon={Building2} to="/landlord/listings"
          hint={live.length && live.length === myListings.length ? 'All approved' : plural(myListings.length, 'listing') + ' total'} />
        <Metric label="Open beds" value={beds.open} icon={BedDouble} to="/landlord/availability"
          hint={'Across ' + plural(occupancy?.freeRooms ?? 0, 'room')} />
        <Metric label="Typical reply" icon={MessageSquare} to="/landlord/analytics"
          value={reply ? Math.round(reply.days) === 0 ? 'Same day' : dayCount(Math.round(reply.days)) : '—'}
          hint={reply ? plural(reply.sample, 'answered request') : 'No replies yet'} />
        <Metric label="Pending" value={waiting.count} icon={Clock3} to="/landlord/reservations"
          hint={waiting.count ? 'Oldest ' + sinceText(queue[0].reservation.date) : 'All caught up'} />
      </div>

      <div className="overview-split">
        <ReservationTrends requests={requests} live={live} />
        <Occupancy beds={beds} oldest={queue[0]?.reservation} onReview={setSelectedId} approvingId={approvingId} />
      </div>
      <RoomBoard listings={live} requests={requests} />
      <div className="overview-split" id="requests" tabIndex={-1}>
        <RequestList requests={requests} listingName={listingName} onReview={setSelectedId} approval={approval} approvingId={approvingId} />
        <RentOverview requests={requests} listingName={listingName} />
      </div>

      <section id="updates" tabIndex={-1}>
        <div className="lo-heading">
          <h2 className="overview-title">Needs you</h2>
          <Link to="/landlord/analytics">Analytics <ArrowRight size={15} /></Link>
        </div>
        <NeedsYou items={queue} onReview={setSelectedId} approvingId={approvingId} onApprove={approve} />
      </section>

      <section>
        <div className="lo-heading">
          <h2 className="overview-title">My listings</h2>
          <Link to="/landlord/listings">All listings <ArrowRight size={15} /></Link>
        </div>
        {myListings.length ? (
          <div className="lo-properties">
            {myListings.slice(0, 4).map((listing) => (
              <ListingCard key={listing.id} listing={listing} requests={requests.filter((r) => r.listingId === listing.id)} peers={publicListings} />
            ))}
          </div>
        ) : (
          <EmptyState icon={Building2} title="No listings yet" body="Add your first boarding house so boarders can find it."
            action={<Link to="/landlord/add-listing" className="ui-button ui-button-primary">Add New Listing</Link>} />
        )}
      </section>

      {dialog && (
        <ReservationDialog leaving={dialogLeaving} reservation={dialog} listingName={listingName(dialog)}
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
