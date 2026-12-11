import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarX, LoaderCircle, MessageCircle, Phone } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { useLingering } from '../../hooks/useMotion'
import { rentLabel } from '../../data/mockData'
import { awaitingMoveIn, moveInMessage, reservationAnchor } from '../../data/reservations'
import ReservationReceipt from '../../components/reservations/ReservationReceipt'
import { EmptyState, ListingImage, Modal, PageHeader, Tabs } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'

const STATUSES = ['Pending', 'Approved', 'Declined', 'Cancelled']

export default function MyReservations() {
  const { user } = useAuth()
  const { myReservations, myReservationsReady, listingById, ownerOf, setReservationStatus, conversations, startConversation } = useData()
  const navigate = useNavigate()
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

      <div className="d-flex flex-column gap-3 mt-4">
        {visible.length === 0 && (
          <EmptyState
            icon={CalendarX}
            title={tab === 'All' ? 'No reservations yet' : `No ${tab.toLowerCase()} reservations`}
            body="Find a room you like and send the landlord a reservation request."
            action={
              <Link to="/boarder/browse" className="btn btn-primary">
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
            <article key={reservation.id} id={reservationAnchor(reservation.id)} className="card reservation-record">
              <div className="card-body p-3 p-lg-4 d-flex flex-column flex-sm-row gap-3">
                {listing && (
                  <div className="thumb thumb-md bg-page">
                    <div className="ratio" style={{ '--bs-aspect-ratio': '62.5%' }}>
                      <ListingImage listing={listing} kind="room" />
                    </div>
                  </div>
                )}
                <div className="flex-grow-1" style={{ minWidth: 0 }}>
                  <ReservationReceipt reservation={reservation} landlordName={owner?.name} listedRent={listing && rentLabel(listing)}>
                    {listing && !listing.removed ? (
                      <Link to={`/boarder/rooms/${listing.id}`} className="fw-semibold text-reset-link">
                        {listing.name}
                      </Link>
                    ) : (
                      <span className="fw-semibold">{reservation.listingName ?? listing?.name ?? 'Listing removed'}</span>
                    )}
                  </ReservationReceipt>
                  <div className="d-flex flex-wrap gap-2 mt-3">
                    {reservation.status === 'Approved' && reservation.stayStatus !== 'moved_out' && (
                      <>
                        <Link className="btn btn-outline-primary" to="/boarder/my-room">My Room</Link>
                        {canMessage && (
                          <button type="button" className="btn btn-primary" disabled={messagingId !== null} onClick={() => messageLandlord(reservation, listing, owner, conversation)}>
                            {messagingId === reservation.id ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <MessageCircle size={16} aria-hidden="true" />}
                            {awaitingMoveIn(reservation) ? 'Arrange move-in' : 'Message landlord'}
                          </button>
                        )}
                        {owner?.phone && (
                          <a href={`tel:${owner.phone.replace(/\s/g, '')}`} className="btn btn-outline-secondary">
                            <Phone size={16} aria-hidden="true" />
                            Call landlord
                          </a>
                        )}
                        {!canMessage && !owner?.phone && <Link to="/contact" className="btn btn-outline-secondary">Get help with this reservation</Link>}
                      </>
                    )}
                    {reservation.status === 'Pending' && (
                      <button type="button" onClick={() => setCancelling(reservation)} className="btn btn-outline-danger">
                        Cancel request
                      </button>
                    )}
                    {['Declined', 'Cancelled'].includes(reservation.status) && (
                      <Link to="/boarder/browse" className="btn btn-outline-secondary">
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
              <button type="button" onClick={() => setCancelling(null)} className="btn btn-outline-secondary" disabled={busy}>
                Keep request
              </button>
              <button type="button" onClick={confirmCancel} className="btn btn-danger" disabled={busy}>
                {busy && <LoaderCircle size={16} className="spin" aria-hidden="true" />}
                Cancel request
              </button>
            </>
          }
        >
          <p className="small text-body-secondary mb-0">
            The landlord of <strong className="text-body">{listingById(cancelDialog.listingId)?.name ?? cancelDialog.listingName ?? 'this listing'}</strong> will be told you’re no longer interested.
          </p>
        </Modal>
      )}
    </div>
  )
}
