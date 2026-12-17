// Numbers behind the landlord charts, computed from the landlord's listings and requests
// (with the API, from GET /landlord/listings and /landlord/reservations).

export const STATUS_ORDER = ['Approved', 'Pending', 'Declined', 'Cancelled']

// Fixed status colors (never reused for other series). Always shown with labels.
export const STATUS_COLORS = {
  light: { Approved: '#5266d8', Pending: '#e89641', Declined: '#ba546b', Cancelled: '#949aab' },
  dark: { Approved: '#92a6ff', Pending: '#ffb961', Declined: '#ee8ca2', Cancelled: '#a8b1c1' },
}

const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'short' })

export function lastMonths(count = 6) {
  const now = new Date()
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1)
    return { key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`, label: monthLabel.format(date) }
  })
}

function lastDays(count) {
  const today = new Date()
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - count + 1 + i)
    return { key: date.toLocaleDateString('en-CA'), label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) }
  })
}

export function requestSeries(requests, range) {
  const daily = range === '30D'
  const periods = daily ? lastDays(30) : lastMonths(range === '6M' ? 6 : 12)
  const series = periods.map((period) => ({
    ...period, count: 0, statuses: Object.fromEntries(STATUS_ORDER.map((status) => [status, 0])),
  }))
  const byPeriod = new Map(series.map((point) => [point.key, point]))
  for (const request of requests) {
    const point = byPeriod.get(request.date.slice(0, daily ? 10 : 7))
    if (!point) continue
    point.count += 1
    if (STATUS_ORDER.includes(request.status)) point.statuses[request.status] += 1
  }
  return series
}

export function landlordAnalytics({ listings, reservations, reviews }) {
  const statusTotals = Object.fromEntries(STATUS_ORDER.map((status) => [status, reservations.filter((item) => item.status === status).length]))
  const decided = statusTotals.Approved + statusTotals.Declined
  const totalRooms = listings.reduce((sum, listing) => sum + listing.totalRooms, 0)
  // A room with no open beds may be full or closed. It need not have an occupant.
  const unavailableRooms = listings.reduce((sum, listing) => sum + (listing.totalRooms - listing.availableRooms), 0)
  const listingIds = new Set(listings.map((listing) => listing.id))
  const myReviews = reviews.filter((item) => listingIds.has(item.listingId))
  // With the API each listing carries its rating ({ average, count }); the demo counts reviews.
  const ratingOf = (listing) => {
    if (listing.rating) return listing.rating
    const own = myReviews.filter((item) => item.listingId === listing.id)
    return { average: own.length ? own.reduce((sum, item) => sum + item.rating, 0) / own.length : 0, count: own.length }
  }
  const ratings = listings.map(ratingOf)
  const reviewCount = ratings.reduce((sum, rating) => sum + rating.count, 0)

  const perListing = listings.map((listing) => {
    const requests = reservations.filter((item) => item.listingId === listing.id)
    const rating = ratingOf(listing)
    const approved = requests.filter((item) => item.status === 'Approved').length
    const declined = requests.filter((item) => item.status === 'Declined').length
    return {
      listing,
      unavailablePercent: listing.totalRooms ? Math.round(((listing.totalRooms - listing.availableRooms) / listing.totalRooms) * 100) : 0,
      views: listing.views,
      requests: requests.length,
      approvalRate: approved + declined ? Math.round((approved / (approved + declined)) * 100) : null,
      rating: rating.count ? rating.average : null,
      reviewCount: rating.count,
    }
  })

  return {
    statusTotals,
    perListing,
    kpis: {
      unavailablePercent: totalRooms ? Math.round((unavailableRooms / totalRooms) * 100) : 0,
      unavailableRooms,
      totalRooms,
      approvalRate: decided ? Math.round((statusTotals.Approved / decided) * 100) : 0,
      averageRating: reviewCount ? ratings.reduce((sum, rating) => sum + rating.average * rating.count, 0) / reviewCount : 0,
      reviewCount,
      totalViews: listings.reduce((sum, listing) => sum + listing.views, 0),
      totalRequests: reservations.length,
    },
  }
}
