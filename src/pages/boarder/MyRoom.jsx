import PhotoGallery from '../../components/listings/PhotoGallery'
import Avatar from '../../components/ui/Avatar'
import { Link } from 'react-router-dom'
import { BedSingle, CloudOff, Phone } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { EmptyState, PageHeader } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'
import { formatDate, formatPeso } from '../../data/mockData'
import { roomProfilePath } from '../../data/rooms'
import { reservationLink } from '../../data/reservations'

export default function MyRoom() {
  const { myReservations, myReservationsReady, myReservationsError, reloadMyReservations, publicListings, ownerOf } = useData()
  if (!myReservationsReady) return <PageSkeleton />

  const approved = myReservations.filter((request) => request.status === 'Approved' && request.stayStatus !== 'moved_out')
  const pending = myReservations.some((request) => request.status === 'Pending')
  return (
    <div>
      <PageHeader title="My Room" subtitle="Room details and move-in information from your approved reservations." />
      {myReservationsError ? (
        <EmptyState icon={CloudOff} title="Your rooms couldn’t be loaded" body={myReservationsError} action={<button className="btn btn-primary" onClick={reloadMyReservations}>Try again</button>} />
      ) : approved.length === 0 ? (
        <EmptyState icon={BedSingle} title={pending ? 'Waiting for landlord approval' : myReservations.some((r) => r.stayStatus === 'moved_out') ? 'No current room' : 'No room assigned yet'}
          body={pending ? 'Your room details will appear here when the landlord approves your request.' : 'Browse available rooms and request a reservation to get started.'}
          action={<div className="d-flex flex-wrap justify-content-center gap-2">
            <Link to="/boarder/browse" className="btn btn-primary">Browse rooms</Link>
            <Link to="/boarder/reservations" className="btn btn-outline-secondary">My reservations</Link>
          </div>} />
      ) : (
        <div className="d-grid gap-3">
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
              ['Room type', room?.type ?? request.roomType],
              ['Capacity', capacity && `${capacity} ${capacity === 1 ? 'bed' : 'beds'}`],
              ['Requested move-in', request.moveIn && formatDate(request.moveIn)],
              ['Address', listing?.address ?? request.address],
              ['Landlord', owner?.name],
            ]
            return <article key={request.id} className="card">
              <div className="card-body p-4">
                <p className="small text-body-secondary mb-1">{listing?.name ?? request.listingName ?? 'Boarding house'}</p>
                <h2 className="h4 mb-3">{room?.name ?? request.roomName ?? 'Approved room'}</h2>
                {photos.length > 0 && <div className="mb-3"><PhotoGallery listing={{ id: request.listingId, name: room?.name ?? request.roomName, photos }} /></div>}
                <dl className="row g-3 small">
                  {facts.filter(([, value]) => value).map(([label, value]) => <div key={label} className="col-6 col-md-4">
                    <dt className="fw-normal text-body-secondary">{label}</dt><dd className="fw-semibold mb-0">{value}</dd>
                  </div>)}
                </dl>
                {(request.roomDescription || room?.description) && <p className="room-note">{request.roomDescription || room.description}</p>}
                <h3 className="h6">My roommates</h3>
                {request.roommates?.length > 0 && <p className="small text-body-secondary">Boarders the landlord has marked as moved in.</p>}
                {request.roommates?.length ? <ul className="list-unstyled d-flex flex-wrap gap-3">
                  {request.roommates.map((peer) => <li className="d-flex align-items-center gap-2" key={peer.id}><Avatar person={peer} />{peer.name}</li>)}
                </ul> : <p className="small text-body-secondary">No roommates listed for this assignment.</p>}
                <div className="border-top pt-3 d-flex flex-wrap gap-2">
                  {room && <Link className="btn btn-primary" to={roomProfilePath(`/boarder/rooms/${listing.id}`, room.id)}>Room details</Link>}
                  <Link className="btn btn-outline-secondary" to={reservationLink(request.id)}>Reservation details</Link>
                  {owner?.phone && <a className="btn btn-outline-secondary" href={`tel:${owner.phone}`}><Phone size={16} />Call landlord</a>}
                </div>
              </div>
            </article>
          })}
        </div>
      )}
    </div>
  )
}
