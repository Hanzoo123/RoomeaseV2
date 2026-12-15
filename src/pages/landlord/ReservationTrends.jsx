import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PeriodPicker, RequestExport } from '../../components/charts/ReportControls'
import { bedCounts, requestSeries } from './landlordOverview'

function TrendLine({ series }) {
  const [active, setActive] = useState(null)
  const peak = Math.max(1, ...series.map((point) => point.count))
  const last = series.length - 1
  const index = active ?? last
  const points = series.map(({ count }, i) => ({ x: i * 500 / last, y: 138 - 120 * count / peak }))
  // Horizontal tangents keep the curve within the actual minimum and maximum.
  const line = points.reduce((path, { x, y }, i) => {
    if (!i) return 'M' + x + ',' + y
    const prev = points[i - 1]
    const mid = (prev.x + x) / 2
    return path + ' C' + mid + ' ' + prev.y + ',' + mid + ' ' + y + ',' + x + ' ' + y
  }, '')
  const countLabel = (i) => series[i].label + ' ' + series[i].key.slice(0, 4) + ' · ' + series[i].count + (series[i].count === 1 ? ' request' : ' requests')
  const total = series.reduce((sum, row) => row.count + sum, 0)
  return (
    <div className="lo-plot">
      <div className="lo-heading">
        <span><b className="lo-value">{total}</b> total</span>
        <RequestExport series={series} />
      </div>
      <span className="lo-detail">{countLabel(index)}</span>
      <div className="lo-chart" onPointerLeave={(event) => {
          if (event.pointerType === 'mouse' && !event.currentTarget.matches(':focus-within')) setActive(null)
        }}
        onPointerMove={(event) => {
          if (event.pointerType !== 'mouse' || event.buttons) return
          const rect = event.currentTarget.getBoundingClientRect()
          setActive(Math.max(0, Math.min(last, Math.round(last * (event.clientX - rect.left) / rect.width))))
        }}>
        <svg viewBox="0 0 500 150" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="lo-fill" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".26" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {[18, 58, 98, 138].map((y) => <path key={y} d={'M0 ' + y + 'H500'} stroke="var(--ov-line)" />)}
          <path d={line + ' L500 150H0Z'} fill="url(#lo-fill)" />
          <path d={line} stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth="2.5" fill="none" />
        </svg>
        <span className="lo-guide" aria-hidden="true" style={{ left: points[index].x / 5 + '%' }} />
        <i style={{ left: points[index].x / 5 + '%', top: points[index].y / 1.5 + '%' }} />
        <input type="range" aria-label="Inspect request counts" min="0" max={last} value={index} aria-valuetext={countLabel(index)}
          onChange={(e) => setActive(Number(e.target.value))} onBlur={() => setActive(null)} />
      </div>
      <div className="lo-axis">
        {[0, Math.floor(last / 3), Math.round(last * 2 / 3), last].map((i) => <span key={i}>{series[i].label}</span>)}
      </div>
    </div>
  )
}

export default function ReservationTrends({ requests, live }) {
  const [range, setRange] = useState('12M')
  const series = requestSeries(requests, range)
  const houses = live.map((listing) => ({ listing, beds: bedCounts(listing.rooms).total })).sort((a, b) => b.beds - a.beds)
  const capacity = houses.reduce((sum, house) => sum + house.beds, 0)
  return (
    <section className="overview-panel lo-trends">
      <div className="lo-heading">
        <div>
          <h2 className="overview-title">Reservation trends</h2>
          <p>{range === '30D' ? 'Daily' : 'Monthly'} requests across all properties</p>
        </div>
        <PeriodPicker range={range} onChange={setRange} />
      </div>
      <div className="lo-trend-content">
        <TrendLine key={range} series={series} />
        {capacity > 0 && (
          <div className="lo-share">
            <div>Beds by property</div>
            <p>{capacity} beds total</p>
            {houses.slice(0, 4).map(({ listing, beds }) => (
              <Link to={'/landlord/listings/' + listing.id} key={listing.id}>
                <span>{listing.name}</span><b>{Math.round(100 * beds / capacity)}%</b>
              </Link>
            ))}
            {houses.length > 4 && <Link to="/landlord/listings">View all {houses.length}</Link>}
          </div>
        )}
      </div>
    </section>
  )
}
