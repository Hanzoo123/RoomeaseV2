import PhotoGallery from '../../components/listings/PhotoGallery'
import Avatar from '../../components/ui/Avatar'
import { Link, useLocation } from 'react-router-dom'
import { BedSingle, CloudOff, Phone } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { EmptyState, PageHeader } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'
import { formatDate, formatPeso } from '../../data/mockData'
import { roomProfilePath } from '../../data/rooms'
import { formatMoveInAmount, moveInTotal } from '../../data/moveInCosts'
import { isCurrentStay, reservationAnchor, reservationLink } from '../../data/reservations'

export default function MyRoom() {
  const { hash } = useLocation()
  const { myReservations, myReservationsReady, myReservationsError, reloadMyReservations, publicListings, ownerOf } = useData()
  if (!myReservationsReady) return <PageSkeleton />

  const approved = myReservations.filter((request) => isCurrentStay(request))
  const pending = myReservations.some((request) => request.status === 'Pending')
  return (
    <div>
      <PageHeader title="My Room" subtitle="Room details and move-in information from your approved reservations." />
      {myReservationsError ? (
        <EmptyState icon={CloudOff} title="Your rooms couldn’t be loaded" body={myReservationsError} action={<button className="ui-button ui-button-primary" onClick={reloadMyReservations}>Try again</button>} />
      ) : approved.length === 0 ? (
        <EmptyState icon={BedSingle} title={pending ? 'Waiting for landlord approval' : myReservations.some((r) => r.stayStatus === 'moved_out') ? 'No current room' : 'No room assigned yet'}
          body={pending ? 'Your room details will appear here when the landlord approves your request.' : 'Browse available rooms and request a reservation to get started.'}
          action={<div className="tw:flex tw:flex-wrap tw:justify-center tw:gap-2">
            <Link to="/boarder/browse" className="ui-button ui-button-primary">Browse rooms</Link>
            <Link to="/boarder/reservations" className="ui-button ui-button-secondary">My reservations</Link>
          </div>} />
      ) : (
        <div className="tw:grid tw:gap-4">
          {approved.map((request) => {
            const listing = publicListings.find((item) => item.id === request.listingId)
            const room = (listing?.rooms ?? listing?.roomOptions)?.find((item) => item.id === request.roomId)
            const photos = request.roomPhotos ?? room?.photos ?? []
            const owner = listing ? ownerOf(listing) : { name: request.landlordName, phone: request.landlordPhone }
            const rent = request.hasSnapshot ? request.rent : room?.rent ?? request.rent
            const capacity = room?.capacity ?? request.capacity
            const facts = [
              ['Stay status', request.stayStatus === 'moved_in' ? 'Moved in' : 'Awaiting move-in'],
              [request.hasSnapshot ? 'Monthly rent at request' : 'Current listed monthly rent', rent != null && formatPeso(rent)],
              ['Move-in total at request', request.hasSnapshot && formatMoveInAmount(moveInTotal(request))],
              ['Room type', room?.type ?? request.roomType],
              ['Capacity', capacity && `${capacity} ${capacity === 1 ? 'bed' : 'beds'}`],
              ['Requested move-in', request.moveIn && formatDate(request.moveIn)],
              ['Address', listing?.address ?? request.address],
              ['Landlord', owner?.name],
            ]
            return <article key={request.id} id={reservationAnchor(request.id)} aria-current={hash === `#${reservationAnchor(request.id)}` ? 'location' : undefined} className="ui-panel reservation-record tw:wrap-anywhere">
              <div className="ui-panel-body tw:p-6">
                <p className="ui-small tw:text-muted tw:mb-1">{listing?.name ?? request.listingName ?? 'Boarding house'}</p>
                <h2 className="ui-title-4 tw:mb-4">{room?.name ?? request.roomName ?? 'Approved room'}</h2>
                {photos.length > 0 && <div className="tw:mb-4"><PhotoGallery listing={{ id: request.listingId, name: room?.name ?? request.roomName, photos }} /></div>}
                <dl className="ui-grid tw:gutter-4 ui-small">
                  {facts.filter(([, value]) => value).map(([label, value]) => <div key={label} className="tw:w-1/2 tw:md:w-1/3">
                    <dt className="tw:font-normal tw:text-muted">{label}</dt><dd className="tw:font-semibold tw:mb-0">{value}</dd>
                  </div>)}
                </dl>
                {(request.roomDescription || room?.description) && <p className="room-note">{request.roomDescription || room.description}</p>}
                <h3 className="ui-title-6">My roommates</h3>
                {request.roommates?.length > 0 && <p className="ui-small tw:text-muted">Boarders the landlord has marked as moved in.</p>}
                {request.roommates?.length ? <ul className="tw:list-none tw:pl-0 tw:flex tw:flex-wrap tw:gap-4">
                  {request.roommates.map((peer) => <li className="tw:flex tw:items-center tw:gap-2" key={peer.id}><Avatar person={peer} />{peer.name}</li>)}
                </ul> : <p className="ui-small tw:text-muted">No roommates listed for this assignment.</p>}
                <div className="tw:border-t tw:pt-4 tw:flex tw:flex-wrap tw:gap-2">
                  {room && <Link className="ui-button ui-button-primary" to={roomProfilePath(`/boarder/rooms/${listing.id}`, room.id)}>Room details</Link>}
                  <Link className="ui-button ui-button-secondary" to={reservationLink(request.id)}>Reservation details</Link>
                  {owner?.phone && <a className="ui-button ui-button-secondary" href={`tel:${owner.phone}`}><Phone size={16} />Call landlord</a>}
                </div>
              </div>
            </article>
          })}
        </div>
      )}
    </div>
  )
}
