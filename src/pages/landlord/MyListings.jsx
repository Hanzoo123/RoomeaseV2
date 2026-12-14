import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, LoaderCircle, Plus, Trash2 } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { useLingering } from '../../hooks/useMotion'
import ListingRow from '../../components/listings/ListingRow'
import { ListingsError } from '../../components/listings/ListingsStatus'
import { listingStatus } from '../../components/listings/ListingStatus'
import { EmptyState, Modal, PageHeader, Tabs } from '../../components/ui'

// Same states as the admin sees: In review → Live, or Needs changes (with the reason).
const TAB_KEYS = { All: null, Live: 'live', 'In review': 'review', 'Needs changes': 'changes', Removed: 'removed' }
const inTab = (listing, value) => !TAB_KEYS[value] || listingStatus(listing).key === TAB_KEYS[value]

export default function MyListings() {
  const { myListings, myListingsReady, myListingsError, reloadMyListings, deleteListing } = useData()
  const [tab, setTab] = useState('All')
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

  const tabs = Object.keys(TAB_KEYS)
    .map((value) => ({ value, label: value, count: myListings.filter((listing) => inTab(listing, value)).length }))
    .filter((item) => item.value !== 'Removed' || item.count > 0)
  const visible = myListings.filter((listing) => inTab(listing, tab))

  return (
    <div>
      <PageHeader
        title="My Boarding Houses"
        subtitle="Edit details, check approval status and manage your listings."
        actions={
          <Link to="/landlord/add-listing" className="ui-button ui-button-primary">
            <Plus size={16} aria-hidden="true" />
            Add New Listing
          </Link>
        }
      />

      <Tabs tabs={tabs} value={tab} onChange={setTab} label="Filter listings by approval status" />

      <div className="tw:flex tw:flex-col tw:gap-4 tw:mt-6">
        {!myListingsReady ? (
          <div className="tw:flex tw:flex-col tw:gap-4 ui-skeleton-group" aria-busy="true" aria-label="Loading your listings">
            {[0, 1].map((key) => (
              <span key={key} className="ui-skeleton tw:rounded-2xl tw:w-full" style={{ height: '8rem' }} />
            ))}
          </div>
        ) : myListingsError ? (
          <ListingsError error={myListingsError} onRetry={reloadMyListings} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={tab === 'All' ? 'No listings yet' : `Nothing under “${tab}”`}
            body={tab === 'All' ? 'Add a boarding house to submit it for review.' : 'Listings with this status will appear here.'}
            action={
              tab === 'All' ? (
                <Link to="/landlord/add-listing" className="ui-button ui-button-primary">Add New Listing</Link>
              ) : (
                <button type="button" className="ui-button ui-button-secondary" onClick={() => setTab('All')}>Show all listings</button>
              )
            }
          />
        ) : (
          visible.map((listing) => (
            <ListingRow key={listing.id} listing={listing}>
              {!listing.removed && (
                <button type="button" onClick={() => setDeleting(listing)} className="ui-button ui-button-link tw:p-0 ui-small tw:font-medium ui-link-danger tw:no-underline tw:inline-flex tw:items-center tw:gap-1">
                  <Trash2 size={16} aria-hidden="true" />
                  Delete
                </button>
              )}
            </ListingRow>
          ))
        )}
      </div>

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
