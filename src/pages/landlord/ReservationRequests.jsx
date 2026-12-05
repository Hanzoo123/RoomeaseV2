import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useLingering } from '../../hooks/useMotion'
import ReservationDialog from '../../components/reservations/ReservationDialog'
import ReservationsTable from '../../components/reservations/ReservationsTable'
import { EmptyState, PageHeader, Tabs } from '../../components/ui'

const STATUSES = ['Pending', 'Approved', 'Declined', 'Cancelled']

export default function ReservationRequests() {
  const { myListings, incomingReservations, incomingReservationsReady, listingById, setReservationStatus } = useData()
  const [tab, setTab] = useState('Pending')
  const [listingFilter, setListingFilter] = useState('')
  const [selectedId, setSelectedId] = useState(null)

  const byListing = listingFilter ? incomingReservations.filter((item) => item.listingId === listingFilter) : incomingReservations
  const tabs = [
    ...STATUSES.map((status) => ({ value: status, label: status, count: byListing.filter((item) => item.status === status).length })),
    { value: 'All', label: 'All', count: byListing.length },
  ]
  const visible = tab === 'All' ? byListing : byListing.filter((item) => item.status === tab)
  const selected = incomingReservations.find((item) => item.id === selectedId)
  // Keeps the dialog's content on screen while it fades out.
  const [dialog, dialogLeaving] = useLingering(selected)
  // A deleted listing still has its name on the request (with the API).
  const listingName = (id, reservation) => listingById(id)?.name ?? reservation?.listingName ?? 'Removed listing'

  return (
    <div>
      <PageHeader title="Reservation Requests" subtitle="Review boarders’ requests and approve or decline them." />

      <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
        <Tabs tabs={tabs} value={tab} onChange={setTab} label="Filter requests by status" />
        <label className="d-flex align-items-center gap-2 small">
          <span className="text-body-secondary text-nowrap">Property</span>
          <select value={listingFilter} onChange={(event) => setListingFilter(event.target.value)} className="form-select fw-medium">
            <option value="">All properties</option>
            {myListings.map((listing) => (
              <option key={listing.id} value={listing.id}>
                {listing.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4">
        {!incomingReservationsReady ? (
          <div className="placeholder-glow" aria-busy="true" aria-label="Loading requests">
            <span className="placeholder rounded-4 w-100" style={{ height: '12rem' }} />
          </div>
        ) : visible.length > 0 ? (
          <ReservationsTable reservations={visible} listingName={listingName} onView={setSelectedId} />
        ) : (
          <EmptyState
            icon={CalendarDays}
            title={tab === 'All' ? 'No reservation requests yet' : `No ${tab.toLowerCase()} requests`}
            body={tab === 'Pending' ? 'You’re all caught up.' : 'Requests from boarders will show up here.'}
          />
        )}
      </div>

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
