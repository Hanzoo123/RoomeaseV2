import { CalendarCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { formatMoveInAmount, moveInTotal } from '../../data/moveInCosts'
import { formatPeso } from '../../data/mockData'

export default function MobileReservationBar({ headingRef, room, active, exact }) {
  const { pathname, search, state } = useLocation()
  const [page, setPage] = useState(null)
  const [bookingVisible, setBookingVisible] = useState(true)

  useEffect(() => {
    const booking = headingRef.current?.closest('section')
    if (!booking) return undefined
    setPage(booking.closest('main'))
    // Use the same measured space as the room tabs, including when text wraps at zoom.
    const nav = booking.closest('.room-details').querySelector('.room-details-nav')
    const header = booking.closest('.listing-site')?.querySelector('.site-header, .topbar')
    let observer
    const sizes = new ResizeObserver(() => {
      const top = (header?.offsetHeight ?? 0) + nav.offsetHeight
      observer?.disconnect()
      observer = new IntersectionObserver(([entry]) => setBookingVisible(entry.isIntersecting), {
        rootMargin: `-${top}px 0px 0px`,
      })
      observer.observe(booking)
    })
    sizes.observe(nav)
    if (header) sizes.observe(header)
    return () => {
      sizes.disconnect()
      observer?.disconnect()
    }
  }, [headingRef])

  if (!page || bookingVisible || (!active && !room)) return null

  const due = moveInTotal(room)
  return createPortal(
    <aside className="mobile-reservation-bar" aria-label="Reservation shortcuts">
      {active ? (
        <p className="ui-small tw:mb-0">
          <strong className="tw:block">{active.status === 'Approved' ? 'Request approved' : 'Request sent'}</strong>
          <span className="tw:text-muted">{active.roomName || active.roomType}</span>
        </p>
      ) : (
        <p className="ui-small tw:mb-0">
          {!exact && <span className="tw:text-muted">From </span>}<strong className="ui-price">{formatPeso(room.rent)}</strong>
          <span className="tw:text-muted"> / mo</span>
          <span className="tw:block tw:text-muted text-xs">
            {due == null ? 'Ask about move-in costs' : `${formatMoveInAmount(due)} at move-in`}
          </span>
        </p>
      )}
      <Link
        state={{ ...state, restoreScrollKey: undefined }}
        to={{ pathname, search, hash: '#reservation' }}
        onClick={() => {
          headingRef.current?.focus({ preventScroll: true })
          setBookingVisible(true)
        }}
        className="ui-button ui-button-primary"
      >
        <CalendarCheck size={17} aria-hidden="true" />
        {active ? 'View request' : 'Request a room'}
      </Link>
    </aside>,
    page,
  )
}
