import { Link } from 'react-router-dom'
import { CheckCircle2, CircleAlert, Clock, ExternalLink, SquarePen } from 'lucide-react'
import { USE_API } from '../../config/api'
import { formatDate } from '../../data/mockData'
import { listingStatus } from '../../components/listings/ListingStatus'

const STATUS = {
  review: { icon: Clock, edge: 'ui-edge-warning', iconColors: 'ui-tint-warning ui-ink-warning', title: 'Waiting for admin review' },
  changes: { icon: CircleAlert, edge: 'ui-edge-danger', iconColors: 'ui-tint-danger ui-ink-danger', title: 'Changes requested' },
  live: { icon: CheckCircle2, edge: 'ui-edge-success', iconColors: 'ui-tint-success ui-ink-success', title: 'Published to RoomEase' },
  removed: { icon: CircleAlert, edge: 'ui-edge-secondary', iconColors: 'ui-tint-secondary ui-ink-secondary', title: 'Listing removed' },
}

export default function ListingReview({ listing }) {
  const { key } = listingStatus(listing)
  const { icon: Icon, edge, iconColors, title } = STATUS[key]
  const submitted = listing.submittedAt && formatDate(listing.submittedAt)

  return (
    <section className={`ui-panel listing-review ${edge}`} aria-labelledby="listing-review-title">
      <div className="ui-panel-body tw:flex tw:flex-wrap tw:items-start tw:gap-4 tw:p-4 tw:md:p-6">
        <span className={`listing-review-icon tw:grid tw:shrink-0 ${iconColors}`}>
          <Icon size={21} aria-hidden="true" />
        </span>
        <div className="listing-review-copy">
          <h2 id="listing-review-title" className="ui-title-5 tw:font-semibold tw:mb-1">{title}</h2>
          {key === 'review' && (
            <>
              <p className="ui-small tw:text-muted tw:mb-0">
                {USE_API ? 'Boarders can find this listing once an admin approves it. We’ll notify you when they make a decision.' : 'This offline demo keeps the listing in review. Admin review is available in the database-backed app.'}
              </p>
              {submitted && <p className="ui-small tw:font-medium tw:mt-2 tw:mb-0">Submitted <time dateTime={listing.submittedAt}>{submitted}</time></p>}
            </>
          )}
          {key === 'changes' && (
            <>
              <p className="ui-small tw:text-muted tw:mb-0">Update your listing and resubmit it for review.</p>
              {listing.rejectionReason && (
                <div className="listing-review-note ui-tint-danger tw:mt-4 tw:px-4 tw:py-2">
                  <p className="text-xs tw:font-semibold ui-ink-danger tw:mb-1">Admin feedback</p>
                  <p className="ui-small tw:mb-0">{listing.rejectionReason}</p>
                </div>
              )}
            </>
          )}
          {key === 'live' && <p className="ui-small tw:text-muted tw:mb-0">Boarders can find this listing and request available rooms.</p>}
          {key === 'removed' && (
            <p className="ui-small tw:text-muted tw:mb-0">
              {listing.removedReason && <span className="tw:block tw:mb-1">{listing.removedReason}</span>}
              Boarders can’t see this listing. <Link to="/contact">Contact the RoomEase team</Link> if you have questions.
            </p>
          )}
        </div>
        {key === 'changes' && (
          <Link to={`/landlord/listings/${listing.id}/edit`} className="ui-button ui-button-primary">
            <SquarePen size={16} aria-hidden="true" />
            Edit and resubmit
          </Link>
        )}
        {key === 'live' && (
          <Link to={`/rooms/${listing.id}`} className="ui-button ui-button-secondary" target="_blank" rel="noopener">
            <ExternalLink size={16} aria-hidden="true" />
            See it as boarders do
            <span className="tw:sr-only"> (opens in a new tab)</span>
          </Link>
        )}
      </div>
    </section>
  )
}
