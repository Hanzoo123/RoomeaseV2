import { ArrowUpRight } from 'lucide-react'
import { formatDate } from '../../data/mockData'
import Avatar from '../ui/Avatar'
import { RequestStatus } from './RequestSummary'

// One set of controls and labels for both the list and the property detail.
export default function ReservationsTable({ reservations, listingName, onView }) {
  return (
    <section className="ui-panel request-list" aria-label="Reservations">
      <div className="request-line request-labels" aria-hidden="true">
        <span>Boarder</span><span>Property and room</span><span>Move-in</span><span>Status</span><span>Action</span>
      </div>
      {reservations.map((reservation) => (
        <article className="request-line" key={reservation.id}>
          <div className="request-person">
            <Avatar person={{ name: reservation.boarder, avatar: reservation.boarderAvatar }} />
            <div>
              <strong>{reservation.boarder}</strong>
              <small>Sent {formatDate(reservation.date)}</small>
            </div>
          </div>
          <div>
            <strong>{listingName(reservation.listingId, reservation)}</strong>
            <small>{[reservation.roomName, reservation.roomType].filter(Boolean).join(' · ')}</small>
          </div>
          <div>
            <strong>{reservation.moveIn ? formatDate(reservation.moveIn) : 'To be arranged'}</strong>
            <small>{reservation.status === 'Approved' ? 'Planned' : 'Requested'} move-in</small>
          </div>
          <RequestStatus reservation={reservation} />
          <button type="button" onClick={() => onView(reservation.id)}
            aria-label={`View request from ${reservation.boarder}`}
            className="ui-button ui-button-secondary">
            {reservation.status === 'Pending' ? 'Review' : 'View'} <ArrowUpRight size={15} aria-hidden="true" />
          </button>
        </article>
      ))}
    </section>
  )
}
