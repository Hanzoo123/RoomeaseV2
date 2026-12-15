import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChartColumn, Eye, Star, ThumbsUp, Wallet } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { landlordAnalytics, requestSeries, STATUS_ORDER } from '../../components/charts/analytics'
import { ListingBarChart, RequestsChart, StatusBreakdownChart } from '../../components/charts/Charts'
import { PeriodPicker, RequestExport } from '../../components/charts/ReportControls'
import { Collection } from '../../components/dashboard/Collection'
import { Metric } from '../../components/dashboard/Overview'
import { EmptyState, PageHeader } from '../../components/ui'
import { formatMoveInAmount } from '../../data/moveInCosts'
import { trackedRent } from './landlordOverview'
import './analytics.css'

const percent = (value) => value == null ? '—' : value + '%'

function Performance({ rows, statusTotals }) {
  return (
    <section className="overview-panel report-performance">
      <h2 className="overview-title">Listing performance</h2>
      <p>All-time activity and current room availability. Approval rate includes answered requests only.</p>
      <table className="ui-table">
        <thead>
          <tr>
            <th scope="col">Property</th>
            <th scope="col">Views</th>
            <th scope="col">Requests</th>
            <th scope="col">Approval rate</th>
            <th scope="col">Rating</th>
            <th scope="col">Rooms unavailable</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ listing, views, requests, approvalRate, rating, reviewCount }) => (
            <tr key={listing.id}>
              <th scope="row">
                <Link to={`/landlord/listings/${listing.id}`} className="text-reset-link">{listing.name}</Link>
              </th>
              <td data-label="Views">{views.toLocaleString('en-PH')}</td>
              <td data-label="Requests">{requests}</td>
              <td data-label="Approval rate">{percent(approvalRate)}</td>
              <td data-label="Rating">
                {rating === null ? 'No reviews' : <span><Star size={13} fill="currentColor" aria-hidden="true" /> {rating.toFixed(1)} ({reviewCount})</span>}
              </td>
              <td data-label="Rooms unavailable">{listing.totalRooms - listing.availableRooms} of {listing.totalRooms}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="report-summary">
        <b>All-time requests</b>
        {STATUS_ORDER.map((status) => <span key={status}>{status} <b>{statusTotals[status]}</b></span>)}
      </div>
    </section>
  )
}

function RequestReport({ requests }) {
  const [range, setRange] = useState('6M')
  const series = requestSeries(requests, range)
  const label = (point) => point.label + ' ' + point.key.slice(0, 4)
  return (
    <section className="report-period" aria-label="Request report">
      <div className="report-toolbar">
        <PeriodPicker range={range} onChange={setRange} />
        <span aria-live="polite">{label(series[0])} – {label(series.at(-1))}</span>
        <RequestExport series={series} byStatus />
      </div>
      <div className="overview-split">
        <RequestsChart series={series} daily={range === '30D'} />
        <StatusBreakdownChart series={series} />
      </div>
    </section>
  )
}

function PropertyReport({ listings, reservations, reviews }) {
  const { statusTotals, perListing, kpis } = landlordAnalytics({ listings, reservations, reviews })
  const stays = trackedRent(reservations)
  const estimate = stays.reduce((sum, stay) => sum + stay.rent, 0)
  const decided = statusTotals.Approved + statusTotals.Declined
  const rooms = kpis.totalRooms ? `${kpis.unavailableRooms} of ${kpis.totalRooms} rooms (${kpis.unavailablePercent}%)` : 'No rooms'
  return (
    <div className="overview">
      <div className="overview-metrics">
        <Metric icon={Eye} label="Listing views" value={kpis.totalViews.toLocaleString('en-PH')} hint={`${kpis.totalRequests} requests all time`} />
        <Metric icon={ThumbsUp} label="Approval rate" value={decided ? percent(kpis.approvalRate) : '—'}
          hint={decided ? `${statusTotals.Approved} approved · ${statusTotals.Declined} declined` : 'No decisions yet'} />
        <Metric icon={Star} label="Average rating" value={kpis.reviewCount ? kpis.averageRating.toFixed(1) : '—'}
          hint={`${kpis.reviewCount} ${kpis.reviewCount === 1 ? 'review' : 'reviews'} all time`} />
        <Metric icon={Wallet} label="Est. monthly rent" value={stays.length ? formatMoveInAmount(estimate) : '—'}
          hint={stays.length ? `${stays.length} ${stays.length === 1 ? 'stay' : 'stays'} with known rent` : 'No tracked rent yet'} />
      </div>
      <p className="report-note">Estimated rent includes reserved and moved-in stays with an agreed rent. RoomEase does not record payments.</p>
      <RequestReport requests={reservations} />
      <div className="report-pair">
        <ListingBarChart title="Rooms unavailable" subtitle={rooms + ' · Includes full and closed rooms.'}
          valueLabel="Unavailable" max={100} format={percent}
          rows={perListing.map(({ listing, unavailablePercent }) => ({
            id: listing.id, label: listing.name, value: listing.totalRooms ? unavailablePercent : null,
          }))} />
        <ListingBarChart title="Views by property" subtitle="All-time views relative to the most viewed listing" valueLabel="Views"
          rows={perListing.map(({ listing, views }) => ({ id: listing.id, label: listing.name, value: views }))} />
      </div>
      <Performance rows={perListing} statusTotals={statusTotals} />
    </div>
  )
}

export default function Analytics() {
  const { myListings, myListingsReady, myListingsError, reloadMyListings, incomingReservations,
    incomingReservationsReady, incomingReservationsError, reloadIncomingReservations, reviews } = useData()
  const [filter, setFilter] = useState('')
  const selected = myListings.find((listing) => listing.id === filter)
  return (
    <div className="workspace-reports">
      <PageHeader title="Analytics" eyebrow="Property reports" icon={ChartColumn}
        subtitle={selected ? selected.name : 'Across all your properties, including unpublished listings.'}
        actions={myListings.length > 1 && (
          <select className="ui-select" aria-label="Filter analytics by property" value={selected?.id ?? ''} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All properties</option>
            {myListings.map((listing) => <option key={listing.id} value={listing.id}>{listing.name}</option>)}
          </select>
        )} />
      <Collection ready={myListingsReady && incomingReservationsReady} error={myListingsError || incomingReservationsError}
        onRetry={() => Promise.all([reloadMyListings(), reloadIncomingReservations()])} label="your reports" layout="cards">
        {myListings.length ? (
          <PropertyReport listings={selected ? [selected] : myListings} reviews={reviews}
            reservations={selected ? incomingReservations.filter((request) => request.listingId === selected.id) : incomingReservations} />
        ) : (
          <EmptyState icon={ChartColumn} title="No data yet" body="Choose Add listing above to start tracking views, requests and room availability." />
        )}
      </Collection>
    </div>
  )
}
