import FloatingSelect from '../../components/ui/FloatingSelect'
import { ResumeDraft } from './ListingDraft'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, BedDouble, Building2, ClipboardList, DoorOpen, LoaderCircle, Trash2 } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { useLingering } from '../../hooks/useMotion'
import ListingRow from '../../components/listings/ListingRow'
import { Collection } from '../../components/dashboard/Collection'
import { bedCounts } from './landlordOverview'
import './portfolio.css'
import { listingStatus } from '../../components/listings/ListingStatus'
import { EmptyState, Modal, PageHeader, Tabs } from '../../components/ui'

// Same states as the admin sees: In review → Live, or Needs changes (with the reason).
const TAB_KEYS = { All: null, Live: 'live', 'In review': 'review', 'Needs changes': 'changes', Removed: 'removed' }
const inTab = (listing, value) => !TAB_KEYS[value] || listingStatus(listing).key === TAB_KEYS[value]

function PortfolioSummary({ listings, pending }) {
  const live = listings.filter((listing) => inTab(listing, 'Live'))
  const rooms = listings.filter((listing) => !listing.removed).flatMap((listing) => listing.rooms)
  const beds = bedCounts(rooms)

  return (
    <section aria-label="Portfolio summary" className="portfolio-summary ui-panel">
      <div>
        <span><Building2 /> Live properties</span>
        <strong>{live.length}</strong> of {listings.length}
      </div>
      <div>
        <span><DoorOpen /> Rooms</span>
        <strong>{rooms.length}</strong> total
      </div>
      <Link to="/landlord/availability?status=available">
        <span><BedDouble /> Open beds <ArrowUpRight /></span>
        <strong>{beds.open}</strong> of {beds.total} beds
      </Link>
      <Link to="/landlord/reservations">
        <span><ClipboardList /> Requests <ArrowUpRight /></span>
        {pending == null ? 'View requests' : <><strong>{pending}</strong> pending</>}
      </Link>
    </section>
  )
}

export default function MyListings() {
  const { myListings, myListingsReady, myListingsError, reloadMyListings, deleteListing, incomingReservations, incomingReservationsReady, incomingReservationsError } = useData()
  const [params, setParams] = useSearchParams()
  const query = params.get('q')?.trim() || ''
  const sort = params.get('sort') || ''
  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true, preventScrollReset: true })
  }
  const setTab = (value) => setFilter('status', TAB_KEYS[value])
  const [deleting, setDeleting] = useState(null)
  const [deleteDialog, deleteLeaving] = useLingering(deleting)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  async function confirmDelete() {
    setBusy(true)
    const result = await deleteListing(deleting)
    setBusy(false)
    if (!result.ok) {
      toast(result.error, 'error')
      return
    }
    toast(`${deleting.name} was deleted.`, 'info')
    setDeleting(null)
  }

  const matches = query
    ? myListings.filter(({ name, area, city, address }) => [name, area, city, address].join(' ').toLowerCase().includes(query.toLowerCase()))
    : myListings
  const tabs = Object.keys(TAB_KEYS)
    .map((value) => ({ value, label: value, count: matches.filter((listing) => inTab(listing, value)).length }))
    .filter((item) => item.value !== 'Removed' || item.count > 0)
  const tab = tabs.find(({ value }) => TAB_KEYS[value] === params.get('status'))?.value || 'All'
  const visible = matches.filter((listing) => inTab(listing, tab))
  if (sort === 'name') visible.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  if (sort === 'beds') visible.sort((a, b) => b.availableSlots - a.availableSlots)
  if (sort === 'rooms') visible.sort((a, b) => b.totalRooms - a.totalRooms)
  const pending = incomingReservationsReady && !incomingReservationsError
    ? incomingReservations.filter((item) => item.status === 'Pending')
    : null

  return (
    <div className="workspace-listings">
      <PageHeader
        title="My Boarding Houses"
        eyebrow="Property portfolio"
        icon={Building2}
      />

      <ResumeDraft />
      <Collection ready={myListingsReady} label="your listings" layout="rows" error={myListingsError} onRetry={reloadMyListings}>
        {myListings.length > 0 && <PortfolioSummary listings={myListings} pending={pending?.length} />}
        {query && (
          <p className="tw:break-all ui-small">
            Search results for “{query}” · <Link to="/landlord/listings">Clear search</Link>
          </p>
        )}
        {myListings.length > 0 && (
          <div className="portfolio-controls">
            <Tabs tabs={tabs} value={tab} onChange={setTab} label="Filter listings by approval status" />
            <FloatingSelect label="Sort properties" value={sort} onChange={(event) => setFilter('sort', event.target.value)}>
              <option value="">Default order</option>
              <option value="name">Name A–Z</option>
              <option value="beds">Most open beds</option>
              <option value="rooms">Most rooms</option>
            </FloatingSelect>
          </div>
        )}
        <span className="tw:sr-only" role="status">{visible.length} of {myListings.length} properties shown</span>

        <div className="workspace-rows">
          {query && !matches.length ? (
            <EmptyState icon={Building2} title="No matching listings" body="Try another name, address or area." />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={Building2}
              title={tab === 'All' ? 'No listings yet' : `Nothing under “${tab}”`}
              body={tab === 'All' ? 'Choose Add listing above. Have your address, photos, room rates and move-in costs ready for review.' : 'Listings with this status will appear here.'}
              action={tab !== 'All' && (
                <button type="button" className="ui-button ui-button-secondary" onClick={() => setTab('All')}>Show all listings</button>
              )}
            />
          ) : (
            visible.map((listing) => (
              <ListingRow key={listing.id} listing={listing} pending={pending?.filter((request) => request.listingId === listing.id).length}>
                {!listing.removed && (
                  <button type="button" onClick={() => setDeleting(listing)} className="workspace-delete"
                    aria-label={`Delete ${listing.name}`} title="Delete listing">
                    <Trash2 size={17} aria-hidden="true" />
                  </button>
                )}
              </ListingRow>
            ))
          )}
        </div>
      </Collection>

      {deleteDialog && (
        <Modal
          leaving={deleteLeaving}
          title="Delete this listing?"
          onClose={() => !busy && setDeleting(null)}
          footer={
            <>
              <button type="button" onClick={() => setDeleting(null)} className="ui-button ui-button-secondary" disabled={busy}>
                Keep listing
              </button>
              <button type="button" onClick={confirmDelete} className="ui-button ui-button-danger" disabled={busy}>
                {busy && <LoaderCircle size={16} className="spin" aria-hidden="true" />}
                {busy ? 'Deleting…' : 'Delete'}
              </button>
            </>
          }
        >
          <p className="ui-small tw:text-muted tw:mb-0">
            <strong className="tw:text-ink">{deleteDialog.name}</strong> will be removed from RoomEase and boarders won’t be able to find it. This can’t be undone.
          </p>
        </Modal>
      )}
    </div>
  )
}
