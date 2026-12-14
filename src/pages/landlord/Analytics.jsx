import { Link } from 'react-router-dom'
import { ChartColumn, DoorOpen, Eye, Star, ThumbsUp } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { landlordAnalytics } from '../../components/charts/analytics'
import { ListingBarChart, RequestsByMonthChart, StatusBreakdownChart } from '../../components/charts/Charts'
import { Stars } from '../../components/reviews/Stars'
import { EmptyState, PageHeader } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'

function Kpi({ icon: Icon, label, value, detail, children }) {
  return (
    <div className="ui-panel tw:h-full">
      <div className="ui-panel-body tw:p-6">
        <div className="tw:flex tw:items-center tw:gap-2 tw:text-muted ui-small tw:mb-2">
          <Icon size={16} className="tw:text-action" aria-hidden="true" />
          {label}
        </div>
        <p className="tw:text-[min(2rem,1.325rem+0.9vw)] tw:font-bold tracking-tight tw:leading-none tw:mb-1">{value}</p>
        {detail && <p className="text-xs tw:text-muted tw:mb-0">{detail}</p>}
        {children}
      </div>
    </div>
  )
}

export default function Analytics() {
  const { myListings, myListingsReady, incomingReservations, incomingReservationsReady, reviews } = useData()

  if (!myListingsReady || !incomingReservationsReady) return <PageSkeleton />
  if (myListings.length === 0) {
    return (
      <div>
        <PageHeader title="Analytics" subtitle="How your boarding houses are doing." />
        <EmptyState
          icon={ChartColumn}
          title="No data yet"
          body="Add a listing to start seeing views, requests and occupancy."
          action={
            <Link to="/landlord/add-listing" className="ui-button ui-button-primary">
              Add New Listing
            </Link>
          }
        />
      </div>
    )
  }

  const { months, perMonth, statusTotals, perListing, kpis } = landlordAnalytics({ listings: myListings, reservations: incomingReservations, reviews })

  return (
    <div className="tw:flex tw:flex-col tw:gap-6">
      <PageHeader title="Analytics" subtitle="How your boarding houses are doing. Updated as boarders view, request and review your listings." />

      <div className="ui-grid tw:gutter-4 stagger">
        <div className="tw:w-1/2 tw:xl:w-1/4">
          <Kpi icon={DoorOpen} label="Occupancy" value={`${kpis.occupancy}%`} detail={`${kpis.occupiedRooms} of ${kpis.totalRooms} rooms filled`}>
            <div className="ui-meter tw:mt-2" role="progressbar" aria-label="Occupancy" aria-valuenow={kpis.occupancy} aria-valuemin={0} aria-valuemax={100}>
              <div className="ui-meter-fill" style={{ width: `${kpis.occupancy}%` }} />
            </div>
          </Kpi>
        </div>
        <div className="tw:w-1/2 tw:xl:w-1/4">
          <Kpi icon={ThumbsUp} label="Approval rate" value={`${kpis.approvalRate}%`} detail={`${statusTotals.Approved} approved · ${statusTotals.Declined} declined`} />
        </div>
        <div className="tw:w-1/2 tw:xl:w-1/4">
          <Kpi icon={Star} label="Average rating" value={kpis.reviewCount ? kpis.averageRating.toFixed(1) : '–'} detail={`${kpis.reviewCount} reviews`}>
            {kpis.reviewCount > 0 && <Stars value={kpis.averageRating} className="tw:mt-1" />}
          </Kpi>
        </div>
        <div className="tw:w-1/2 tw:xl:w-1/4">
          <Kpi icon={Eye} label="Listing views" value={kpis.totalViews.toLocaleString('en-PH')} detail={`${kpis.totalRequests} reservation requests`} />
        </div>
      </div>

      <div className="ui-grid tw:gutter-4">
        <div className="tw:lg:w-2/3">
          <RequestsByMonthChart months={months} perMonth={perMonth} />
        </div>
        <div className="tw:lg:w-1/3">
          <StatusBreakdownChart totals={statusTotals} />
        </div>
      </div>

      <div className="ui-grid tw:gutter-4">
        <div className="tw:lg:w-1/2">
          <ListingBarChart
            title="Occupancy by property"
            subtitle="Share of rooms currently filled"
            valueLabel="Occupancy"
            max={100}
            format={(value) => `${value}%`}
            rows={perListing.map((item) => ({ label: item.listing.name, value: item.occupancy }))}
          />
        </div>
        <div className="tw:lg:w-1/2">
          <ListingBarChart
            title="Views by property"
            subtitle="Times boarders opened each listing"
            valueLabel="Views"
            rows={perListing.map((item) => ({ label: item.listing.name, value: item.views }))}
          />
        </div>
      </div>

      <section className="ui-panel tw:overflow-hidden">
        <div className="ui-panel-body tw:p-6 tw:pb-2">
          <h2 className="tw:text-[1rem] tw:font-semibold tw:mb-0">Listing performance</h2>
        </div>
        <div className="ui-table-scroll">
          <table className="ui-table tw:align-middle tw:mb-0 table-min ui-small">
            <thead>
              <tr>
                <th scope="col" className="tw:px-6">Property</th>
                <th scope="col" className="tw:text-end">Views</th>
                <th scope="col" className="tw:text-end">Requests</th>
                <th scope="col" className="tw:text-end">Approval rate</th>
                <th scope="col">Rating</th>
                <th scope="col" className="tw:px-6" style={{ width: '22%' }}>Occupancy</th>
              </tr>
            </thead>
            <tbody>
              {perListing.map((item) => (
                <tr key={item.listing.id}>
                  <th scope="row" className="tw:px-6 tw:font-medium">
                    <Link to={`/landlord/listings/${item.listing.id}`} className="text-reset-link">
                      {item.listing.name}
                    </Link>
                  </th>
                  <td className="tw:text-end">{item.views.toLocaleString('en-PH')}</td>
                  <td className="tw:text-end">{item.requests}</td>
                  <td className="tw:text-end">{item.approvalRate === null ? '–' : `${item.approvalRate}%`}</td>
                  <td>
                    {item.rating === null ? (
                      <span className="tw:text-muted">No reviews</span>
                    ) : (
                      <span className="tw:inline-flex tw:items-center tw:gap-1">
                        <Star size={13} className="tw:text-warning" fill="currentColor" aria-hidden="true" />
                        {item.rating.toFixed(1)} <span className="tw:text-muted">({item.reviewCount})</span>
                      </span>
                    )}
                  </td>
                  <td className="tw:px-6">
                    <div className="tw:flex tw:items-center tw:gap-2">
                      <div className="ui-meter tw:grow" role="progressbar" aria-label={`${item.listing.name} occupancy`} aria-valuenow={item.occupancy} aria-valuemin={0} aria-valuemax={100}>
                        <div className="ui-meter-fill" style={{ width: `${item.occupancy}%` }} />
                      </div>
                      <span className="tw:whitespace-nowrap" style={{ width: '2.75rem' }}>
                        {item.occupancy}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
