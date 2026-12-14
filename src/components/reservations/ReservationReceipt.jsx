import { formatMoveInAmount, moveInTotal } from '../../data/moveInCosts'
import { formatDate, formatPeso } from '../../data/mockData'
import { StatusPill } from '../ui'

export default function ReservationReceipt({ reservation, children, landlordName = reservation.landlordName, listedRent }) {
  const roomLabel = [reservation.roomName, reservation.roomType].filter(Boolean).join(' · ') || 'See listing for room details'
  const rent = reservation.rent == null ? listedRent : formatPeso(reservation.rent)

  return (
    <>
      <div className="tw:flex tw:flex-wrap tw:items-start tw:justify-between tw:gap-2">
        <div className="tw:wrap-anywhere">
          {children}
          <p className="ui-small tw:text-muted tw:mt-1 tw:mb-0">Request #{reservation.id}</p>
        </div>
        <StatusPill status={reservation.status} />
      </div>
      <dl className="ui-grid tw:gutter-2 tw:my-2 ui-small tw:wrap-anywhere">
        <div className="tw:w-full">
          <dt className="tw:text-muted tw:font-normal">Room</dt>
          <dd className="tw:font-medium tw:mb-0">{roomLabel}</dd>
        </div>
        <div className="tw:w-1/2">
          <dt className="tw:text-muted tw:font-normal">Request sent</dt>
          <dd className="tw:mb-0">{reservation.date ? formatDate(reservation.date) : 'Date unavailable'}</dd>
        </div>
        <div className="tw:w-1/2">
          <dt className="tw:text-muted tw:font-normal">Requested move-in</dt>
          <dd className="tw:font-medium tw:mb-0">{reservation.moveIn ? formatDate(reservation.moveIn) : 'To be arranged'}</dd>
        </div>
        {rent && (
          <div className="tw:w-full">
            <dt className="tw:text-muted tw:font-normal">{reservation.hasSnapshot ? 'Monthly rent at request' : 'Current listed monthly rent'}</dt>
            <dd className="tw:mb-0">{rent}</dd>
            {reservation.hasSnapshot && reservation.currentRent != null && reservation.currentRent !== reservation.rent && (
              <>
                <dt className="tw:text-muted tw:font-normal">Current listed monthly rent</dt>
                <dd className="tw:mb-0">{formatPeso(reservation.currentRent)}</dd>
              </>
            )}
          </div>
        )}
        {reservation.hasSnapshot && (
          <div className="tw:w-full">
            <dt className="tw:text-muted tw:font-normal">Move-in total at request</dt>
            <dd className="tw:mb-0">{formatMoveInAmount(moveInTotal(reservation))}</dd>
          </div>
        )}
      </dl>
      {reservation.status === 'Pending' && (
        <p className="ui-small tw:pt-2 tw:border-t tw:mb-0">The landlord will review your request. We’ll notify you when they reply.</p>
      )}
      {reservation.status === 'Approved' && (
        <p className="ui-small tw:pt-2 tw:border-t tw:mb-0">
          {reservation.stayStatus === 'moved_out' ? 'Stay completed. The landlord recorded your move-out.' :
            reservation.stayStatus === 'moved_in' ? 'The landlord confirmed your move-in.' :
              <>Contact <strong>{landlordName || 'the landlord'}</strong> to arrange your move-in.</>}
        </p>
      )}
      {['Cancelled', 'Declined'].includes(reservation.status) && reservation.landlordNote && (
        <div className="ui-small ui-tint-danger ui-ink-danger tw:rounded-xl tw:px-4 tw:py-2 tw:mt-4">
          <p className="tw:font-semibold tw:mb-1">Landlord’s reason</p>
          <p className="tw:mb-0">{reservation.landlordNote}</p>
        </div>
      )}
    </>
  )
}
