import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CalendarCheck, CalendarX, LoaderCircle, MessageCircle, Phone } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import CancelRequest from '../../components/reservations/CancelRequest'
import { rentLabel } from '../../data/mockData'
import { isCurrentStay, awaitingMoveIn, moveInMessage, reservationAnchor } from '../../data/reservations'
import ReservationReceipt from '../../components/reservations/ReservationReceipt'
import { EmptyState, PageHeader, Tabs } from '../../components/ui'
import { Collection } from '../../components/dashboard/Collection'
import RoomPreview from '../../components/listings/RoomPreview'

const STATUSES = ['Pending', 'Approved', 'Declined', 'Cancelled']

export default function MyReservations() {
  const { user } = useAuth()
  const { myReservations, myReservationsReady, myReservationsError, reloadMyReservations, listingById, ownerOf, conversations, startConversation } = useData()
  const navigate = useNavigate()
  const { hash } = useLocation()
  const [tab, setTab] = useState('All')
  const [messagingId, setMessagingId] = useState(null)
  const toast = useToast()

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

  const tabs = [
    { value: 'All', label: 'All', count: myReservations.length },
    ...STATUSES.map((status) => ({ value: status, label: status, count: myReservations.filter((item) => item.status === status).length })),
  ]
  const visible = tab === 'All' ? myReservations : myReservations.filter((item) => item.status === tab)

  return (
    <div className="request-page">
      <PageHeader title="My Reservations" eyebrow="Booking history" icon={CalendarCheck} subtitle="Track the rooms you’ve requested and the landlord’s response." />
      <Collection ready={myReservationsReady} error={myReservationsError} onRetry={reloadMyReservations} layout="rows" label="your reservations">
        <Tabs tabs={tabs} value={tab} onChange={setTab} label="Filter reservations by status" />

        <div className="request-records">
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
            const room = (listing?.rooms ?? listing?.roomOptions)?.find((item) => item.id === reservation.roomId)
            const photos = reservation.roomPhotos?.length ? reservation.roomPhotos : room?.photos
            return (
              <article key={reservation.id} id={reservationAnchor(reservation.id)} aria-current={hash === `#${reservationAnchor(reservation.id)}` ? 'location' : undefined} className="ui-panel reservation-record">
                <div className="request-body">
                  {listing && (
                    <div className="request-photo">
                      <RoomPreview listing={{ ...listing, searchRoom: { photos, type: reservation.roomType } }} />
                    </div>
                  )}
                  <div className="tw:grow" style={{ minWidth: 0 }}>
                    <ReservationReceipt reservation={reservation} landlordName={owner?.name} listedRent={listing?.price > 0 && rentLabel(listing)}>
                      {listing && !listing.removed ? (
                        <Link to={`/boarder/rooms/${listing.id}`} className="text-reset-link">
                          {listing.name}
                        </Link>
                      ) : (
                        <span>{reservation.listingName ?? listing?.name ?? 'Listing removed'}</span>
                      )}
                    </ReservationReceipt>
                    <div className="request-actions">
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
                      {reservation.status === 'Pending' && <CancelRequest reservation={reservation} />}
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
      </Collection>
    </div>
  )
}
