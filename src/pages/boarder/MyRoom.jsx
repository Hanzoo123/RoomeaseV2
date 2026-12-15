import { Link, useLocation } from 'react-router-dom'
import { BedSingle, KeyRound, Phone } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { roomProfilePath } from '../../data/rooms'
import { isCurrentStay, reservationAnchor, reservationLink } from '../../data/reservations'
import { Collection } from '../../components/dashboard/Collection'
import PhotoGallery from '../../components/listings/PhotoGallery'
import RequestSummary from '../../components/reservations/RequestSummary'
import Avatar from '../../components/ui/Avatar'
import { EmptyState, PageHeader } from '../../components/ui'
import { MoveInCosts, StayPanel } from './StayOverview'
import useArrival from './useArrival'
import './boarder-overview.css'

function Assignment({ request }) {
  const { hash } = useLocation()
  const arrival = useArrival(request)
  const { publicListings, ownerOf } = useData()
  const listing = publicListings.find((item) => item.id === request.listingId)
  const room = (listing?.rooms ?? listing?.roomOptions)?.find((item) => item.id === request.roomId)
  const photos = request.roomPhotos?.length ? request.roomPhotos : room?.photos
  const owner = listing ? ownerOf(listing) : { name: request.landlordName, phone: request.landlordPhone }
  const capacity = room?.capacity ?? request.capacity
  const details = [
    ['Capacity', capacity && `${capacity} ${capacity === 1 ? 'bed' : 'beds'}`],
    ['Landlord', owner?.name],
    ['Address', listing?.address ?? request.address],
  ]

  return (
    <article id={reservationAnchor(request.id)} aria-current={hash === `#${reservationAnchor(request.id)}` ? 'location' : undefined} className="overview-split assignment">
      <div className="overview-panel">
        <RequestSummary reservation={{ ...request, roomName: request.roomName ?? room?.name, roomType: request.roomType ?? room?.type,
          rent: request.hasSnapshot ? request.rent : room?.rent ?? request.rent,
          moveInCosts: request.hasSnapshot ? request.moveInCosts : room?.moveInCosts ?? request.moveInCosts }}>
          <h2 className="overview-title">{listing?.name ?? request.listingName ?? 'Boarding house'}</h2>
        </RequestSummary>
        {photos?.length > 0 && <PhotoGallery listing={{ id: request.listingId, name: room?.name ?? request.roomName, photos }} />}
        <dl className="request-facts">
          {details.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        {(request.roomDescription || room?.description) && <p className="room-note">{request.roomDescription || room.description}</p>}
        <h3 className="ui-title-6">My roommates</h3>
        {request.roommates?.length ? (
          <>
            <p className="ui-small tw:text-muted">Boarders the landlord has marked as moved in.</p>
            <ul className="tw:list-none tw:pl-0 tw:flex tw:flex-wrap tw:gap-4">
              {request.roommates.map((peer) => <li className="tw:flex tw:items-center tw:gap-2" key={peer.id}><Avatar person={peer} />{peer.name}</li>)}
            </ul>
          </>
        ) : <p className="ui-small tw:text-muted">No roommates listed for this assignment.</p>}
        <div className="request-actions">
          {room && <Link className="ui-button ui-button-primary" to={roomProfilePath(`/boarder/rooms/${listing.id}`, room.id)}>Room details</Link>}
          <Link className="ui-button ui-button-secondary" to={reservationLink(request.id)}>Reservation details</Link>
          {owner?.phone && <a className="ui-button ui-button-secondary" href={`tel:${owner.phone}`}><Phone size={16} aria-hidden="true" />Call landlord</a>}
        </div>
      </div>
      <div className="overview">
        <StayPanel arrival={arrival} listing={listing} />
        <MoveInCosts request={request} room={room} listing={listing} />
      </div>
    </article>
  )
}

export default function MyRoom() {
  const { myReservations, myReservationsReady, myReservationsError, reloadMyReservations } = useData()
  const approved = myReservations.filter((item) => isCurrentStay(item))
  const pending = myReservations.some((item) => item.status === 'Pending')

  return (
    <div className="boarder-overview request-page">
      <PageHeader title="My Room" eyebrow="Your stay" icon={KeyRound} subtitle="Review your room, move-in costs and arrival plans." />
      <Collection ready={myReservationsReady} error={myReservationsError} onRetry={reloadMyReservations} layout="rows" label="your rooms">
        {approved.length === 0 ? (
          <EmptyState icon={BedSingle} title={pending ? 'Waiting for landlord approval' : myReservations.some((r) => r.stayStatus === 'moved_out') ? 'No current room' : 'No room assigned yet'}
            body={pending ? 'Your room details will appear here when the landlord approves your request.' : 'Browse available rooms and request a reservation to get started.'}
            action={<div className="tw:flex tw:flex-wrap tw:justify-center tw:gap-2">
              <Link to="/boarder/browse" className="ui-button ui-button-primary">Browse rooms</Link>
              <Link to="/boarder/reservations" className="ui-button ui-button-secondary">My reservations</Link>
            </div>} />
        ) : approved.map((request) => <Assignment key={request.id} request={request} />)}
      </Collection>
    </div>
  )
}
