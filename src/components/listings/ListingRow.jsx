import { Link } from 'react-router-dom'
import { ArrowUpRight, MapPin, SquarePen } from 'lucide-react'
import { rentLabel } from '../../data/mockData'
import { MonthlyRent } from '../dashboard/Collection'
import { listingStatus } from './ListingStatus'
import { ListingImage } from '../ui'

export default function ListingRow({ listing, children }) {
  const { totalRooms, availableRooms } = listing
  const status = listingStatus(listing)
  const path = `/landlord/listings/${listing.id}`
  const area = [listing.area, listing.city].filter(Boolean).join(', ')

  return (
    <article className="ui-panel workspace-property">
      <div className="workspace-property-photo">
        <ListingImage listing={listing} kind="house" />
      </div>
      <div className="tw:min-w-0">
        <span className="workspace-status" data-state={status.key}>{status.label}</span>
        <h3 title={listing.name}>{listing.name}</h3>
        <p className="workspace-detail"><MapPin size={15} aria-hidden="true" /><span className="tw:truncate" title={area}>{area}</span></p>
      </div>
      <div className="workspace-inventory">
        <MonthlyRent amount={totalRooms && listing.price > 0 ? rentLabel(listing) : null} />
        <span>{availableRooms} of {totalRooms} rooms available</span>
        <div aria-hidden="true"><span style={{ width: `${totalRooms ? 100 * availableRooms / totalRooms : 0}%` }} /></div>
      </div>
      <div className="workspace-property-actions">
        {children}
        {!listing.removed && (
          <Link to={path + '/edit'} className="ui-button ui-button-secondary">
            <SquarePen size={15} aria-hidden="true" />
            {status.key === 'changes' ? 'Edit and resubmit' : 'Edit'}
          </Link>
        )}
        <Link to={path} className="ui-button ui-button-primary">
          View <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
      {status.key === 'changes' && listing.rejectionReason && (
        <p className="ui-notice ui-notice-danger ui-small tw:col-span-full tw:mb-0">
          <strong>Admin feedback</strong><br />{listing.rejectionReason}
        </p>
      )}
    </article>
  )
}
