import { Link } from 'react-router-dom'
import { Eye, SquarePen } from 'lucide-react'
import { rentLabel } from '../../data/mockData'
import ListingStatus from './ListingStatus'
import { ListingImage } from '../ui'

// Landlord-side summary row for one boarding house.
export default function ListingRow({ listing, children }) {
  return (
    <article className="ui-panel">
      <div className="ui-panel-body tw:p-4 tw:flex tw:flex-col tw:sm:flex-row tw:sm:items-center tw:gap-4">
        <div className="thumb thumb-lg">
          <div className="ui-media">
            <ListingImage listing={listing} kind="house" />
          </div>
        </div>
        <div className="tw:grow" style={{ minWidth: 0 }}>
          <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-2">
            <h3 className="tw:text-[1rem] tw:font-semibold tw:mb-0">{listing.name}</h3>
            <ListingStatus listing={listing} />
          </div>
          {listing.approval === 'Rejected' && !listing.removed && listing.rejectionReason && (
            <p className="ui-small ui-ink-danger tw:mt-1 tw:mb-0">
              <strong>Admin feedback</strong><br /> {listing.rejectionReason}
            </p>
          )}
          <p className="ui-small tw:text-muted tw:mt-1 tw:mb-1">
            {listing.area}, {listing.city}
          </p>
          <p className="ui-small tw:text-muted tw:mb-2">
            <span className="tw:text-[1rem] tw:font-bold tw:text-ink">{rentLabel(listing)}</span> / month
          </p>
          <span className="ui-tag tw:border bg-page tw:text-muted tw:font-normal">
            Available: {listing.availableRooms} of {listing.totalRooms} rooms
          </span>
        </div>
        <div className="tw:flex tw:flex-wrap tw:justify-end tw:gap-4 tw:self-end ui-small tw:font-medium">
          {children}
          {!listing.removed && (
            <Link to={`/landlord/listings/${listing.id}/edit`} className="tw:inline-flex tw:items-center tw:gap-1 text-reset-link">
              <SquarePen size={16} aria-hidden="true" />
              {listing.approval === 'Rejected' ? 'Edit and resubmit' : 'Edit'}
            </Link>
          )}
          <Link to={`/landlord/listings/${listing.id}`} className="tw:inline-flex tw:items-center tw:gap-1 text-reset-link">
            <Eye size={16} aria-hidden="true" />
            View
          </Link>
        </div>
      </div>
    </article>
  )
}
