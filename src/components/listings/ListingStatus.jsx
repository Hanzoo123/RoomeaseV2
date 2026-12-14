// One status for a listing across the landlord and admin pages, using the PHP site's wording.
export function listingStatus(listing) {
  if (listing.removed) return { key: 'removed', label: 'Removed', className: 'ui-solid-dark' }
  if (listing.approval === 'Approved') return { key: 'live', label: 'Live', className: 'ui-solid-success' }
  if (listing.approval === 'Rejected') return { key: 'changes', label: 'Needs changes', className: 'ui-solid-danger' }
  return { key: 'review', label: 'In review', className: 'ui-solid-warning' }
}

export default function ListingStatus({ listing, className = '' }) {
  const status = listingStatus(listing)
  return <span className={`ui-tag ${status.className} ${className}`}>{status.label}</span>
}
