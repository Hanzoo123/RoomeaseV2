import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { backendFileUrl } from '../../config/api'
import { formRoom, roomErrors, roomValues } from '../../data/rooms'
import { resizeImage } from '../../data/images'
import Avatar from '../../components/ui/Avatar'
import { PageHeader } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'
import { ListingsError } from '../../components/listings/ListingsStatus'
import RoomsEditor from './RoomsEditor'

function RoomForm({ listing, room }) {
  const { saveRoom, startConversation, incomingReservations, incomingReservationsReady, incomingReservationsError } = useData()
  const navigate = useNavigate()
  const toast = useToast()
  const [original] = useState(room)
  const [fields, setFields] = useState(() => [formRoom(room)])
  const [photos, setPhotos] = useState(() => room?.gallery?.map(({ id, path }) => ({ id, src: backendFileUrl(path) })) ?? (room?.photos ?? []).map((src) => ({ src })))
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const people = new Map(incomingReservations.filter((r) => r.status === 'Approved' && r.listingId === listing.id && r.roomId === room?.id).map((r) => [r.boarderId, r]))

  async function addPhotos(event) {
    const files = Array.from(event.target.files)
    event.target.value = ''
    if (files.length + photos.length > 5) return setMessage('Choose up to five photos in total.')
    if (files.some((file) => file.size > 10 * 1024 * 1024)) return setMessage('Choose images under 10 MB each.')
    setBusy(true)
    setMessage('')
    try {
      const added = []
      for (const file of files) added.push({ src: await resizeImage(file) })
      setPhotos([...photos, ...added])
    } catch {
      setMessage('One of the images could not be read.')
    } finally {
      setBusy(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    const invalid = roomErrors(fields)
    setErrors(invalid)
    if (Object.keys(invalid).length) return
    setBusy(true)
    try {
      const result = await saveRoom(listing, original, roomValues(fields[0]), photos)
      if (!result.ok) {
        setErrors(result.fields ?? {})
        setMessage(result.error)
        return
      }
      toast(original ? 'Room updated.' : 'Room added.')
      navigate('/landlord/availability')
    } finally {
      setBusy(false)
    }
  }

  async function messageBoarder(person) {
    const result = await startConversation({ listing, boarderId: person.boarderId, boarderDbId: person.boarderDbId, boarderName: person.boarder, landlordName: person.landlordName })
    if (result.ok) navigate(`/landlord/messages/${result.id}`)
    else toast(result.error, 'error')
  }

  return <div className="content-narrow">
    <PageHeader back={<Link to="/landlord/availability">Back to Manage Rooms</Link>} title={room ? `Edit ${room.name}` : 'Add room'} subtitle={listing.name} />
    <form onSubmit={submit}>
      <fieldset disabled={busy} className="d-grid gap-3">
        <section className="card card-body">
          <h2 className="h5">Room photos</h2>
          <p className="small text-body-secondary">The first photo is the cover. Add up to five.</p>
          <div className="d-flex flex-wrap gap-3">
            {photos.map((photo, index) => <figure key={index} className="mb-2">
              <img src={photo.src} alt={`Room photo ${index + 1}`} className="rounded object-fit-cover" width="128" height="96" />
              <figcaption><button type="button" className="btn btn-sm btn-link" onClick={() => setPhotos(photos.filter((_, i) => i !== index))} aria-label={`Remove photo ${index + 1}`}>Remove</button></figcaption>
            </figure>)}
          </div>
          <label className="small">Add photos ({photos.length}/5)<input className="form-control mt-1" type="file" multiple disabled={photos.length >= 5} accept="image/jpeg,image/png,image/webp" onChange={addPhotos} /></label>
        </section>
        <section className="card card-body"><h2 className="h5">Room information</h2><RoomsEditor single rooms={fields} errors={errors} onChange={setFields} /></section>
        {message && <p role="alert" className="alert alert-danger">{message}</p>}
        <button className="btn btn-primary justify-self-start">{busy ? 'Working…' : room ? 'Save room changes' : 'Add room'}</button>
      </fieldset>
    </form>
    {room && <section className="card card-body mt-4"><h2 className="h5">Approved boarders</h2>
      {incomingReservationsError || (!incomingReservationsReady ? 'Loading boarders…' : people.size === 0 ? 'No approved boarders for this room.' :
        [...people.values()].map((person) => <div className="d-flex align-items-center flex-wrap gap-2 border-top py-2" key={person.boarderId}>
          <Avatar person={{ name: person.boarder, avatar: person.boarderAvatar }} /><div className="flex-grow-1"><strong>{person.boarder}</strong><small className="d-block">{person.boarderEmail}</small></div>
          <button className="btn btn-outline-primary btn-sm" onClick={() => messageBoarder(person)}>Message</button>
        </div>))}
    </section>}
  </div>
}

export default function RoomEditorPage() {
  const { listingId, roomId } = useParams()
  const { myListings, myListingsReady, myListingsError, reloadMyListings } = useData()
  if (!myListingsReady) return <PageSkeleton />
  if (myListingsError) return <ListingsError error={myListingsError} onRetry={reloadMyListings} />
  const listing = myListings.find((item) => item.id === listingId && !item.removed)
  const room = listing?.rooms.find((item) => String(item.id) === roomId)
  if (!listing || (roomId !== 'new' && !room)) return <p>Room unavailable. <Link to="/landlord/availability">Back to Manage Rooms</Link></p>
  return <RoomForm key={`${listingId}/${roomId}`} listing={listing} room={room} />
}
