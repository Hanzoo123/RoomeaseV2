import { Link } from 'react-router-dom'
import { ArrowUpRight, DoorOpen, Inbox, MapPin, SquarePen } from 'lucide-react'
import { rentLabel } from '../../data/mockData'
import { openBedsLabel } from '../../data/rooms'
import { MonthlyRent } from '../dashboard/Collection'
import { listingStatus } from './ListingStatus'
import { ListingImage } from '../ui'

export default function ListingRow({ listing, pending, children }) {
  const { totalRooms, availableRooms, availableSlots } = listing
  const status = listingStatus(listing)
  const path = `/landlord/listings/${listing.id}`
  const area = [listing.area, listing.city].filter(Boolean).join(', ')
  const changes = status.key === 'changes'
  const feedback = changes ? listing.rejectionReason : listing.removed && listing.removedReason

  return (
    <article className="ui-panel workspace-property">
      <div className="workspace-property-photo">
        <ListingImage listing={listing} kind="house" />
      </div>
      <div className="tw:min-w-0">
        <div className="portfolio-labels">
          <span className="workspace-status" data-state={status.key}>{status.label}</span>
          {!listing.removed && pending > 0 && (
            <Link to={path + '#requests'}><Inbox size={14} aria-hidden="true" />{pending} pending</Link>
          )}
        </div>
        <h3><Link to={path}>{listing.name}<ArrowUpRight size={18} aria-hidden="true" /></Link></h3>
        <p className="workspace-detail"><MapPin size={15} aria-hidden="true" /><span>{area}</span></p>
        <MonthlyRent amount={totalRooms && listing.price > 0 ? rentLabel(listing) : null} />
      </div>
      <div className="workspace-inventory">
        <strong>{status.key === 'live' ? openBedsLabel(availableSlots) : 'Not published'}</strong>
        <span>{availableRooms} of {totalRooms} rooms available</span>
        <div aria-hidden="true"><span style={{ width: `${totalRooms ? 100 * availableRooms / totalRooms : 0}%` }} /></div>
      </div>
      {!listing.removed && (
        <div className="workspace-property-actions">
          <Link to={changes ? path + '/edit' : `/landlord/availability?property=${listing.id}`} className="ui-button ui-button-primary">
            {changes ? <SquarePen size={16} aria-hidden="true" /> : <DoorOpen size={16} aria-hidden="true" />}
            {changes ? 'Edit and resubmit' : 'Manage rooms'}
          </Link>
          {!changes && (
            <Link to={path + '/edit'} className="ui-button ui-button-secondary">
              <SquarePen size={15} aria-hidden="true" /> Edit
            </Link>
          )}
          {children}
        </div>
      )}
      {feedback && (
        <p className="ui-notice ui-notice-danger ui-small tw:col-span-full tw:mb-0">
          <strong>Admin feedback</strong><br />{feedback}
        </p>
      )}
    </article>
  )
}
