import test from 'node:test'
import assert from 'node:assert/strict'
import { landlordAnalytics, requestSeries } from '../src/components/charts/analytics.js'

test('request reports include only the selected periods and separate statuses', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2027, 0, 3, 12) })
  const requests = [
    { date: '2026-07-31', status: 'Declined' },
    { date: '2026-08-01', status: 'Cancelled' },
    { date: '2026-12-31', status: 'Pending' },
    { date: '2027-01-03', status: 'Approved' },
    { date: '2027-01-03', status: 'Approved' },
  ]
  const months = requestSeries(requests, '6M')
  assert.equal(months[0].key, '2026-08')
  assert.equal(months[0].statuses.Cancelled, 1)
  assert.equal(months.at(-1).statuses.Approved, 2)
  assert.equal(months.at(-2).statuses.Pending, 1)
  for (const period of months) assert.equal(Object.values(period.statuses).reduce((a, b) => a + b), period.count)
})

test('unavailable rooms include closures, approval excludes cancellations, and reviews are weighted by count', () => {
  const report = landlordAnalytics({
    listings: [
      { id: 'closed', totalRooms: 2, availableRooms: 0, views: 1, rating: { count: 1, average: 3 } },
      { id: 'open', totalRooms: 3, availableRooms: 2, views: 5, rating: { count: 3, average: 5 } },
    ],
    reservations: ['Approved', 'Pending', 'Cancelled'].map((status) => ({ listingId: 'open', status })),
    reviews: [],
  })
  assert.equal(report.kpis.unavailableRooms, 3)
  assert.equal(report.kpis.unavailablePercent, 60)
  assert.equal(report.kpis.averageRating, 4.5)
  assert.equal(report.kpis.totalViews, 6)
  assert.equal(report.kpis.approvalRate, 100)
  assert.equal(report.perListing[0].approvalRate, null)
  assert.equal(report.perListing[1].unavailablePercent, 33)
})
