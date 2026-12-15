import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Building2, LoaderCircle, Trash2 } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { useLingering } from '../../hooks/useMotion'
import ListingRow from '../../components/listings/ListingRow'
import { Collection } from '../../components/dashboard/Collection'
import { listingStatus } from '../../components/listings/ListingStatus'
import { EmptyState, Modal, PageHeader, Tabs } from '../../components/ui'

// Same states as the admin sees: In review → Live, or Needs changes (with the reason).
const TAB_KEYS = { All: null, Live: 'live', 'In review': 'review', 'Needs changes': 'changes', Removed: 'removed' }
const inTab = (listing, value) => !TAB_KEYS[value] || listingStatus(listing).key === TAB_KEYS[value]

export default function MyListings() {
  const { myListings, myListingsReady, myListingsError, reloadMyListings, deleteListing } = useData()
  const [params] = useSearchParams()
  const query = params.get('q')?.trim() || ''
  const [filter, setFilter] = useState({})
  const setTab = (value) => setFilter({ query, value })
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
    ? myListings.filter(({ name, area, address }) => [name, area, address].join(' ').toLowerCase().includes(query.toLowerCase()))
    : myListings
  const tabs = Object.keys(TAB_KEYS)
    .map((value) => ({ value, label: value, count: matches.filter((listing) => inTab(listing, value)).length }))
    .filter((item) => item.value !== 'Removed' || item.count > 0)
  const tab = filter.query === query && tabs.some((item) => item.value === filter.value) ? filter.value : 'All'
  const visible = matches.filter((listing) => inTab(listing, tab))

  return (
    <div className="workspace-listings">
      <PageHeader
        title="My Boarding Houses"
        eyebrow="Property portfolio"
        icon={Building2}
        subtitle="Check availability, review approval status and update your listings."
      />

      <Collection ready={myListingsReady} label="your listings" layout="rows" error={myListingsError} onRetry={reloadMyListings}>
        {query && (
          <p className="tw:break-all ui-small">
            Search results for “{query}” · <Link to="/landlord/listings" onClick={() => setTab('All')}>Clear search</Link>
          </p>
        )}
        <Tabs tabs={tabs} value={tab} onChange={setTab} label="Filter listings by approval status" />

        <div className="workspace-rows">
          {query && !matches.length ? (
            <EmptyState icon={Building2} title="No matching listings" body="Try another name, address or area." />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={Building2}
              title={tab === 'All' ? 'No listings yet' : `Nothing under “${tab}”`}
              body={tab === 'All' ? 'Choose Add listing above to submit your first boarding house for review.' : 'Listings with this status will appear here.'}
              action={tab !== 'All' && (
                <button type="button" className="ui-button ui-button-secondary" onClick={() => setTab('All')}>Show all listings</button>
              )}
            />
          ) : (
            visible.map((listing) => (
              <ListingRow key={listing.id} listing={listing}>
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
