import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CalendarX, LoaderCircle, MessageCircle, Phone } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { useLingering } from '../../hooks/useMotion'
import { rentLabel } from '../../data/mockData'
import { awaitingMoveIn, isCurrentStay, moveInMessage, reservationAnchor } from '../../data/reservations'
import ReservationReceipt from '../../components/reservations/ReservationReceipt'
import { EmptyState, ListingImage, Modal, PageHeader, Tabs } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'

const STATUSES = ['Pending', 'Approved', 'Declined', 'Cancelled']

export default function MyReservations() {
  const { user } = useAuth()
  const { myReservations, myReservationsReady, listingById, ownerOf, setReservationStatus, conversations, startConversation } = useData()
  const navigate = useNavigate()
  const { hash } = useLocation()
  const [tab, setTab] = useState('All')
  const [cancelling, setCancelling] = useState(null)
  const [cancelDialog, cancelLeaving] = useLingering(cancelling)
  const [busy, setBusy] = useState(false)
  const [messagingId, setMessagingId] = useState(null)
  const toast = useToast()

  async function confirmCancel() {
    setBusy(true)
    const result = await setReservationStatus(cancelling, 'Cancelled')
    setBusy(false)
    setCancelling(null)
    toast(result.ok ? 'Reservation request cancelled.' : result.error, result.ok ? 'info' : 'error')
  }

  async function messageLandlord(reservation, listing, owner, conversation) {
    const draft = moveInMessage(reservation)
    const state = draft ? { draft } : undefined
    if (conversation) {
      navigate(`/boarder/messages/${conversation.id}`, { state })
      return
    }
    setMessagingId(reservation.id)
    const result = await startConversation({ listing, boarderId: user.id, boarderName: user.name, landlordName: owner?.name })
    setMessagingId(null)
    if (result.ok) navigate(`/boarder/messages/${result.id}`, { state })
    else toast(result.error, 'error')
  }

  if (!myReservationsReady) return <PageSkeleton />

  const tabs = [
    { value: 'All', label: 'All', count: myReservations.length },
    ...STATUSES.map((status) => ({ value: status, label: status, count: myReservations.filter((item) => item.status === status).length })),
  ]
  const visible = tab === 'All' ? myReservations : myReservations.filter((item) => item.status === tab)

  return (
    <div>
      <PageHeader title="My Reservations" subtitle="Track the rooms you’ve requested and the landlord’s response." />
      <Tabs tabs={tabs} value={tab} onChange={setTab} label="Filter reservations by status" />

      <div className="tw:flex tw:flex-col tw:gap-4 tw:mt-6">
        {visible.length === 0 && (
          <EmptyState
            icon={CalendarX}
            title={tab === 'All' ? 'No reservations yet' : `No ${tab.toLowerCase()} reservations`}
            body="Find a room you like and send the landlord a reservation request."
            action={
              <Link to="/boarder/browse" className="ui-button ui-button-primary">
                Browse rooms
              </Link>
            }
          />
        )}

        {visible.map((reservation) => {
          const listing = listingById(reservation.listingId)
          // With the API the request carries the house's name and landlord, even if it's no longer listed.
          const owner = listing ? ownerOf(listing) : reservation.landlordName && { name: reservation.landlordName, phone: reservation.landlordPhone }
          const conversation = conversations.find((item) => item.listingId === reservation.listingId)
          const canMessage = Boolean(conversation || (listing && !listing.removed))
          return (
            <article key={reservation.id} id={reservationAnchor(reservation.id)} aria-current={hash === `#${reservationAnchor(reservation.id)}` ? 'location' : undefined} className="ui-panel reservation-record tw:wrap-anywhere">
              <div className="ui-panel-body tw:p-4 tw:lg:p-6 tw:flex tw:flex-col tw:sm:flex-row tw:gap-4">
                {listing && (
                  <div className="thumb thumb-md bg-page">
                    <div className="ui-media">
                      <ListingImage listing={listing} kind="room" />
                    </div>
                  </div>
                )}
                <div className="tw:grow" style={{ minWidth: 0 }}>
                  <ReservationReceipt reservation={reservation} landlordName={owner?.name} listedRent={listing && rentLabel(listing)}>
                    {listing && !listing.removed ? (
                      <Link to={`/boarder/rooms/${listing.id}`} className="tw:font-semibold text-reset-link">
                        {listing.name}
                      </Link>
                    ) : (
                      <span className="tw:font-semibold">{reservation.listingName ?? listing?.name ?? 'Listing removed'}</span>
                    )}
                  </ReservationReceipt>
                  <div className="tw:flex tw:flex-wrap tw:gap-2 tw:mt-4">
                    {isCurrentStay(reservation) && (
                      <>
                        <Link className="ui-button ui-button-outline" to={`/boarder/my-room#${reservationAnchor(reservation.id)}`}>My Room</Link>
                        {canMessage && (
                          <button type="button" className="ui-button ui-button-primary" disabled={messagingId !== null} aria-busy={messagingId === reservation.id} onClick={() => messageLandlord(reservation, listing, owner, conversation)}>
                            {messagingId === reservation.id ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <MessageCircle size={16} aria-hidden="true" />}
                            {awaitingMoveIn(reservation) ? 'Arrange move-in' : 'Message landlord'}
                          </button>
                        )}
                        {owner?.phone && (
                          <a href={`tel:${owner.phone.replace(/\s/g, '')}`} className="ui-button ui-button-secondary">
                            <Phone size={16} aria-hidden="true" />
                            Call landlord
                          </a>
                        )}
                        {!canMessage && !owner?.phone && <Link to="/contact" className="ui-button ui-button-secondary">Get help with this reservation</Link>}
                      </>
                    )}
                    {reservation.status === 'Pending' && (
                      <button type="button" onClick={() => setCancelling(reservation)} className="ui-button ui-button-danger-outline">
                        Cancel request
                      </button>
                    )}
                    {['Declined', 'Cancelled'].includes(reservation.status) && (
                      <Link to="/boarder/browse" className="ui-button ui-button-secondary">
                        Find another room
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {cancelDialog && (
        <Modal
          leaving={cancelLeaving}
          title="Cancel this request?"
          onClose={() => !busy && setCancelling(null)}
          footer={
            <>
              <button type="button" onClick={() => setCancelling(null)} className="ui-button ui-button-secondary" disabled={busy}>
                Keep request
              </button>
              <button type="button" onClick={confirmCancel} className="ui-button ui-button-danger" disabled={busy} aria-busy={busy}>
                {busy && <LoaderCircle size={16} className="spin" aria-hidden="true" />}
                Cancel request
              </button>
            </>
          }
        >
          <p className="ui-small tw:text-muted tw:mb-0">
            The landlord of <strong className="tw:text-ink">{listingById(cancelDialog.listingId)?.name ?? cancelDialog.listingName ?? 'this listing'}</strong> will be told you’re no longer interested.
          </p>
        </Modal>
      )}
    </div>
  )
}
