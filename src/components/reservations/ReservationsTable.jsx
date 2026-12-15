import { formatDate } from '../../data/mockData'
import { StatusPill } from '../ui'

export default function ReservationsTable({ reservations, listingName, onView, approvingId }) {
  return (
    <div className="ui-panel tw:overflow-hidden">
      <div className="ui-table-scroll" role="region" aria-label="Reservation requests" tabIndex={0}>
        <table className="ui-table ui-table-interactive tw:align-middle tw:mb-0 table-min">
          <thead>
            <tr className="text-xs">
              {['Date', 'Boarder', 'Property', 'Room', 'Status', 'Action'].map((heading) => (
                <th key={heading} scope="col" className="tw:px-6 tw:py-4 tw:font-semibold">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reservations.map((reservation) => (
              <tr key={reservation.id}>
                <td className="tw:px-6 tw:py-4 tw:whitespace-nowrap tw:text-muted">{formatDate(reservation.date)}</td>
                <td className="tw:px-6 tw:py-4 tw:whitespace-nowrap tw:font-medium">{reservation.boarder}</td>
                <td className="tw:px-6 tw:py-4 tw:wrap-anywhere tw:min-w-40 tw:max-w-72 tw:text-muted">{listingName(reservation.listingId, reservation)}</td>
                <td className="tw:px-6 tw:py-4 tw:wrap-anywhere tw:min-w-40 tw:max-w-72 tw:text-muted">{reservation.roomName ? `${reservation.roomName} · ${reservation.roomType}` : reservation.roomType}</td>
                <td className="tw:px-6 tw:py-4">
                  <StatusPill status={reservation.status} />
                </td>
                <td className="tw:px-6 tw:py-4">
                  <button
                    type="button"
                    disabled={approvingId === reservation.id}
                    onClick={() => onView(reservation.id)}
                    aria-label={`View request from ${reservation.boarder}`}
                    className="ui-button tw:min-h-11 ui-button-primary tw:px-4"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
