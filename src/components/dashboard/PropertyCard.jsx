import { Link } from 'react-router-dom'
import { Eye, SquarePen } from 'lucide-react'
import { propertyCheck } from '../../data/insights'
import { rentLabel } from '../../data/mockData'
import ListingStatus from '../listings/ListingStatus'
import { ListingImage } from '../ui'

// A landlord's listing with how it is doing: occupancy, interest, and the one thing worth doing.
export function PropertyCard({ listing, requests, peers }) {
  const taken = listing.totalRooms - listing.availableRooms
  const percent = listing.totalRooms ? Math.round((taken / listing.totalRooms) * 100) : 0
  const waiting = requests.filter((item) => item.status === 'Pending').length
  const check = propertyCheck({ listing, requests: requests.length, peers })
  const live = listing.approval === 'Approved' && !listing.removed

  return (
    <article className="ui-panel property-card tw:wrap-anywhere">
      <div className="ui-panel-body tw:p-4 tw:flex tw:flex-col tw:sm:flex-row tw:gap-4">
        <div className="thumb thumb-lg tw:shrink-0">
          <div className="ui-media">
            <ListingImage listing={listing} kind="house" />
          </div>
        </div>

        <div className="tw:grow" style={{ minWidth: 0 }}>
          <div className="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2">
            <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-2">
              <h3 className="tw:text-[1rem] tw:font-semibold tw:mb-0">{listing.name}</h3>
              <ListingStatus listing={listing} />
            </div>
            <p className="ui-small tw:text-muted tw:mb-0">
              <span className="tw:font-bold tw:text-ink">{rentLabel(listing)}</span> / month · {listing.area}
            </p>
          </div>

          {live && listing.totalRooms > 0 && (
            <div className="tw:mt-4">
              <div className="tw:flex tw:flex-wrap tw:gap-1 tw:justify-between ui-small tw:mb-1">
                <span>
                  <strong>{taken}</strong> of {listing.totalRooms} rooms with no open beds
                </span>
                <span className="tw:text-muted">{listing.availableSlots} {listing.availableSlots === 1 ? 'bed' : 'beds'} free</span>
              </div>
              <div className="occupancy-bar" role="progressbar" aria-label={`${listing.name} with no open beds`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
                <span style={{ width: `${percent}%` }} />
              </div>
            </div>
          )}

          {live && (
            <p className="property-stats">
              <span>
                <strong>{listing.views}</strong> views
              </span>
              <span>
                <strong>{requests.length}</strong> {requests.length === 1 ? 'request' : 'requests'}
              </span>
              {waiting > 0 && (
                <Link to="/landlord/reservations" className="tw:font-medium">
                  {waiting} waiting on you
                </Link>
              )}
            </p>
          )}

          {check && (
            <p className="property-check" data-tone={check.tone}>
              <span>{check.text}</span>
              {check.action && (
                <Link to={check.action.to} className="tw:font-medium">
                  {check.action.label}
                </Link>
              )}
            </p>
          )}
        </div>

        <div className="tw:flex tw:sm:flex-col tw:justify-end tw:gap-4 ui-small tw:font-medium tw:shrink-0">
          {!listing.removed && (
            <Link to={`/landlord/listings/${listing.id}/edit`} className="tw:inline-flex tw:items-center tw:gap-1 text-reset-link">
              <SquarePen size={16} aria-hidden="true" />
              Edit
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
