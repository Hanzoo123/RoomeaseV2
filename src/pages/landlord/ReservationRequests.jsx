import { useState } from 'react'
import { CalendarDays, CloudOff } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useLingering } from '../../hooks/useMotion'
import ReservationDialog from '../../components/reservations/ReservationDialog'
import ReservationsTable from '../../components/reservations/ReservationsTable'
import { EmptyState, PageHeader, Tabs } from '../../components/ui'

const STATUSES = ['Pending', 'Approved', 'Declined', 'Cancelled']

export default function ReservationRequests() {
  const { myListings, incomingReservations, incomingReservationsReady, incomingReservationsError, reloadIncomingReservations, listingById, setReservationStatus } = useData()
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

      <div className="tw:flex tw:flex-col tw:lg:flex-row tw:lg:items-center tw:justify-between tw:gap-4">
        <Tabs tabs={tabs} value={tab} onChange={setTab} label="Filter requests by status" />
        <label className="tw:flex tw:min-w-0 tw:items-center tw:gap-2 ui-small">
          <span className="tw:text-muted tw:whitespace-nowrap">Property</span>
          <select value={listingFilter} onChange={(event) => setListingFilter(event.target.value)} className="ui-select tw:min-w-0 tw:font-medium">
            <option value="">All properties</option>
            {myListings.map((listing) => (
              <option key={listing.id} value={listing.id}>
                {listing.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="tw:mt-6">
        {!incomingReservationsReady ? (
          <div className="ui-skeleton-group" aria-busy="true" aria-label="Loading requests">
            <span className="ui-skeleton tw:rounded-2xl tw:w-full" style={{ height: '12rem' }} />
          </div>
        ) : incomingReservationsError ? (
          <EmptyState icon={CloudOff} title="Requests couldn’t be loaded" body={incomingReservationsError}
            action={<button className="ui-button ui-button-primary" onClick={reloadIncomingReservations}>Try again</button>} />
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
