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
    <article className="card property-card">
      <div className="card-body p-3 d-flex flex-column flex-sm-row gap-3">
        <div className="thumb thumb-lg flex-shrink-0">
          <div className="ratio" style={{ '--bs-aspect-ratio': '62.5%' }}>
            <ListingImage listing={listing} kind="house" />
          </div>
        </div>

        <div className="flex-grow-1" style={{ minWidth: 0 }}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <h3 className="fs-6 fw-semibold mb-0">{listing.name}</h3>
              <ListingStatus listing={listing} />
            </div>
            <p className="small text-body-secondary mb-0">
              <span className="fw-bold text-body">{rentLabel(listing)}</span> / month · {listing.area}
            </p>
          </div>

          {live && listing.totalRooms > 0 && (
            <div className="mt-3">
              <div className="d-flex justify-content-between small mb-1">
                <span>
                  <strong>{taken}</strong> of {listing.totalRooms} rooms taken
                </span>
                <span className="text-body-secondary">{listing.availableSlots} {listing.availableSlots === 1 ? 'bed' : 'beds'} free</span>
              </div>
              <div className="occupancy-bar" role="progressbar" aria-label={`${listing.name} occupancy`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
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
                <Link to="/landlord/reservations" className="fw-medium">
                  {waiting} waiting on you
                </Link>
              )}
            </p>
          )}

          {check && (
            <p className="property-check" data-tone={check.tone}>
              <span>{check.text}</span>
              {check.action && (
                <Link to={check.action.to} className="fw-medium">
                  {check.action.label}
                </Link>
              )}
            </p>
          )}
        </div>

        <div className="d-flex flex-sm-column justify-content-end gap-3 small fw-medium flex-shrink-0">
          {!listing.removed && (
            <Link to={`/landlord/listings/${listing.id}/edit`} className="d-inline-flex align-items-center gap-1 text-reset-link">
              <SquarePen size={16} aria-hidden="true" />
              Edit
            </Link>
          )}
          <Link to={`/landlord/listings/${listing.id}`} className="d-inline-flex align-items-center gap-1 text-reset-link">
            <Eye size={16} aria-hidden="true" />
            View
          </Link>
        </div>
      </div>
    </article>
  )
}
