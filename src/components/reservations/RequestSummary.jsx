import { formatMoveInAmount, moveInTotal } from '../../data/moveInCosts'
import { formatDate } from '../../data/mockData'
import { StatusPill } from '../ui'
import './reservations.css'

// A requested date is never a record of an actual move-in.
export function RequestStatus({ reservation }) {
  const phase = { moved_in: 'Moved in', moved_out: 'Stay completed', reserved: 'Bed reserved' }[reservation.stayStatus]
  return (
    <span className="request-status">
      <StatusPill status={reservation.status} />
      {reservation.status === 'Approved' && phase && <span>{phase}</span>}
    </span>
  )
}

export default function RequestSummary({ reservation, children, listedRent }) {
  const { hasSnapshot, rent, currentRent, date, moveIn, roomName, roomType } = reservation
  const monthly = rent != null || hasSnapshot ? formatMoveInAmount(rent) : listedRent || 'Ask landlord'
  const details = [
    ['Request sent', date ? formatDate(date) : 'Date unavailable'],
    [reservation.status === 'Approved' ? 'Planned move-in' : 'Requested move-in', moveIn ? formatDate(moveIn) : 'To be arranged'],
    [hasSnapshot ? 'Monthly rent at request' : 'Current listed monthly rent', monthly],
    [hasSnapshot ? 'Move-in total at request' : 'Listed move-in total', formatMoveInAmount(moveInTotal(reservation))],
  ]
  if (hasSnapshot && currentRent != null && currentRent !== rent) {
    details.push(['Current listed monthly rent', formatMoveInAmount(currentRent)])
  }
  return (
    <div className="request-summary">
      <div className="request-heading">
        <div>
          <span className="request-id">Request #{reservation.id}</span>
          <div className="request-title">{children}</div>
          <p>{[roomName, roomType].filter(Boolean).join(' · ') || 'See listing for room details'}</p>
        </div>
        <RequestStatus reservation={reservation} />
      </div>
      <dl className="request-facts">
        {details.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
      </dl>
    </div>
  )
}
