import { Link } from 'react-router-dom'
import { CheckCircle2, CircleAlert, Clock, ExternalLink, SquarePen } from 'lucide-react'
import { USE_API } from '../../config/api'
import { formatDate } from '../../data/mockData'
import { listingStatus } from '../../components/listings/ListingStatus'

const STATUS = {
  review: { icon: Clock, tone: 'warning', title: 'Waiting for admin review' },
  changes: { icon: CircleAlert, tone: 'danger', title: 'Changes requested' },
  live: { icon: CheckCircle2, tone: 'success', title: 'Published to RoomEase' },
  removed: { icon: CircleAlert, tone: 'secondary', title: 'Listing removed' },
}

export default function ListingReview({ listing }) {
  const { key } = listingStatus(listing)
  const { icon: Icon, tone, title } = STATUS[key]
  const submitted = listing.submittedAt && formatDate(listing.submittedAt)

  return (
    <section className={`card listing-review border-${tone}-subtle`} aria-labelledby="listing-review-title">
      <div className="card-body d-flex flex-wrap align-items-start gap-3 p-3 p-md-4">
        <span className={`listing-review-icon d-grid flex-shrink-0 bg-${tone}-subtle text-${tone}-emphasis`}>
          <Icon size={21} aria-hidden="true" />
        </span>
        <div className="listing-review-copy">
          <h2 id="listing-review-title" className="h5 fw-semibold mb-1">{title}</h2>
          {key === 'review' && (
            <>
              <p className="small text-body-secondary mb-0">
                {USE_API ? 'Boarders can find this listing once an admin approves it. We’ll notify you when they make a decision.' : 'This offline demo keeps the listing in review. Admin review is available in the database-backed app.'}
              </p>
              {submitted && <p className="small fw-medium mt-2 mb-0">Submitted <time dateTime={listing.submittedAt}>{submitted}</time></p>}
            </>
          )}
          {key === 'changes' && (
            <>
              <p className="small text-body-secondary mb-0">Update your listing and resubmit it for review.</p>
              {listing.rejectionReason && (
                <div className="listing-review-note bg-danger-subtle mt-3 px-3 py-2">
                  <p className="text-xs fw-semibold text-danger-emphasis mb-1">Admin feedback</p>
                  <p className="small mb-0">{listing.rejectionReason}</p>
                </div>
              )}
            </>
          )}
          {key === 'live' && <p className="small text-body-secondary mb-0">Boarders can find this listing and request available rooms.</p>}
          {key === 'removed' && (
            <p className="small text-body-secondary mb-0">
              {listing.removedReason && <span className="d-block mb-1">{listing.removedReason}</span>}
              Boarders can’t see this listing. <Link to="/contact">Contact the RoomEase team</Link> if you have questions.
            </p>
          )}
        </div>
        {key === 'changes' && (
          <Link to={`/landlord/listings/${listing.id}/edit`} className="btn btn-primary">
            <SquarePen size={16} aria-hidden="true" />
            Edit and resubmit
          </Link>
        )}
        {key === 'live' && (
          <Link to={`/rooms/${listing.id}`} className="btn btn-outline-secondary" target="_blank" rel="noopener">
            <ExternalLink size={16} aria-hidden="true" />
            See it as boarders do
            <span className="visually-hidden"> (opens in a new tab)</span>
          </Link>
        )}
      </div>
    </section>
  )
}
