import { activeReservationFor } from '../../data/reservations'
import RequestSummary from './RequestSummary'

export default function ReservationReceipt({ reservation, children, landlordName = reservation.landlordName, listedRent }) {
  return (
    <>
      <RequestSummary reservation={reservation} listedRent={listedRent}>{children}</RequestSummary>
      {reservation.status === 'Pending' && (
        <p className="ui-small tw:text-muted tw:mb-0">The landlord will review your request. We’ll notify you when they reply.</p>
      )}
      {reservation.status === 'Approved' && (
        <p className="ui-small tw:text-muted tw:mb-0">
          {reservation.stayStatus === 'moved_out' ? 'Stay completed. The landlord recorded your move-out.' :
            reservation.stayStatus === 'moved_in' ? 'The landlord confirmed your move-in.' :
            !activeReservationFor([reservation], reservation.listingId) ? 'This approval is in your reservation history.' :
              <>Contact <strong>{landlordName || 'the landlord'}</strong> to arrange your move-in.</>}
        </p>
      )}
      {['Cancelled', 'Declined'].includes(reservation.status) && reservation.landlordNote && (
        <div className="ui-small ui-tint-danger ui-ink-danger tw:rounded-xl tw:px-4 tw:py-2">
          <p className="tw:font-semibold tw:mb-1">Landlord’s reason</p>
          <p className="tw:mb-0">{reservation.landlordNote}</p>
        </div>
      )}
    </>
  )
}
