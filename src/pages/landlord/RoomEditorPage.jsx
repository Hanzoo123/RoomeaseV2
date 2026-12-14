import StatusPage from '../StatusPage'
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

function RoomForm({ listing, room, resetForm }) {
  const { saveRoom, updateStay, startConversation, incomingReservations, incomingReservationsReady, incomingReservationsError } = useData()
  const navigate = useNavigate()
  const toast = useToast()
  const [original] = useState(room)
  const [fields, setFields] = useState(() => [formRoom(room)])
  const [photos, setPhotos] = useState(() => room?.gallery?.map(({ id, path }) => ({ id, src: backendFileUrl(path) })) ?? (room?.photos ?? []).map((src) => ({ src })))
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const people = incomingReservations.filter((r) => r.status === 'Approved' && r.listingId === listing.id && r.roomId === room?.id)
  const [dirty, setDirty] = useState(false)
  const otherRooms = listing.rooms.filter((item) => item.id !== room?.id)
  function editRoom(next) {
    setDirty(true)
    setFields(next)
    if (Object.keys(errors).length) setErrors(roomErrors(next, otherRooms))
  }

  async function move(person, action) {
    if (action === 'no_show') {
      const detail = person.stayStatus === 'reserved' ? 'Their reserved bed will reopen.' : 'This older approval has no tracked bed hold. Check the room count separately.'
      if (!window.confirm(`Cancel ${person.boarder}’s reservation as a no-show? ${detail}`)) return
    }
    if (action === 'move_out' && !window.confirm(`Mark ${person.boarder} as moved out and release their bed?`)) return
    setBusy(true)
    try {
      const result = await updateStay(person, action)
      if (!result.ok) return toast(result.error, 'error')
      toast(action === 'no_show' ? 'Reservation cancelled as a no-show.' : action === 'move_in' ? 'Boarder moved in.' : 'Boarder moved out. Bed released.')
      resetForm()
    } finally {
      setBusy(false)
    }
  }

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
      setDirty(true)
      setPhotos([...photos, ...added])
    } catch {
      setMessage('One of the images could not be read.')
    } finally {
      setBusy(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    const invalid = roomErrors(fields, otherRooms)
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
      <fieldset disabled={busy} className="tw:grid tw:gap-4">
        <section className="ui-panel ui-panel-body">
          <h2 className="ui-title-5">Room photos</h2>
          <p className="ui-small tw:text-muted">The first photo is the cover. Add up to five.</p>
          <div className="tw:flex tw:flex-wrap tw:gap-4">
            {photos.map((photo, index) => <figure key={index} className="tw:mb-2">
              <img src={photo.src} alt={`Room photo ${index + 1}`} className="tw:rounded-lg tw:object-cover" width="128" height="96" />
              <figcaption><button type="button" className="ui-button ui-button-small ui-button-link" onClick={() => { setDirty(true); setPhotos(photos.filter((_, i) => i !== index)) }} aria-label={`Remove photo ${index + 1}`}>Remove</button></figcaption>
            </figure>)}
          </div>
          <label className="ui-small">Add photos ({photos.length}/5)<input className="ui-field tw:mt-1" type="file" multiple disabled={photos.length >= 5} accept="image/jpeg,image/png,image/webp" onChange={addPhotos} /></label>
        </section>
        <section className="ui-panel ui-panel-body"><h2 className="ui-title-5">Room information</h2><RoomsEditor single rooms={fields} errors={errors} onChange={editRoom} /></section>
        {message && <p role="alert" className="ui-notice ui-notice-danger">{message}</p>}
        <button className="ui-button ui-button-primary justify-self-start">{busy ? 'Working…' : room ? 'Save room changes' : 'Add room'}</button>
      </fieldset>
    </form>
    {room && <section className="ui-panel ui-panel-body tw:mt-6"><h2 className="ui-title-5">Approved boarders</h2>
      {dirty && <p className="ui-small">Save your room edits before recording a move.</p>}
      {incomingReservationsError || (!incomingReservationsReady ? 'Loading boarders…' : people.length === 0 ? 'No approved boarders for this room.' :
        people.map((person) => <div className="tw:flex tw:items-center tw:flex-wrap tw:gap-2 tw:border-t tw:py-2" key={person.id}>
          <Avatar person={{ name: person.boarder, avatar: person.boarderAvatar }} /><div className="tw:grow"><strong>{person.boarder}</strong><small className="tw:block">{person.boarderEmail}</small>
            <small>Move-in requested {person.moveIn} · {person.stayStatus === 'moved_in' ? 'Moved in' : person.stayStatus === 'moved_out' ? 'Moved out' : 'Awaiting move-in'}</small></div>
          {person.stayStatus !== 'moved_out' && <button className="ui-button ui-button-outline ui-button-small" disabled={busy || dirty}
            onClick={() => move(person, person.stayStatus === 'moved_in' ? 'move_out' : 'move_in')}>
            {person.stayStatus === 'moved_in' ? 'Mark moved out' : 'Mark moved in'}
          </button>}
          {!['moved_in', 'moved_out'].includes(person.stayStatus) && <button className="ui-button ui-button-danger-outline ui-button-small" disabled={busy || dirty}
            onClick={() => move(person, 'no_show')}>Cancel as no-show</button>}
          <button className="ui-button ui-button-outline ui-button-small" onClick={() => messageBoarder(person)}>Message</button>
        </div>))}
    </section>}
  </div>
}

export default function RoomEditorPage() {
  const [revision, setRevision] = useState(0)
  const { listingId, roomId } = useParams()
  const { myListings, myListingsReady, myListingsError, reloadMyListings } = useData()
  if (!myListingsReady) return <PageSkeleton />
  if (myListingsError) return <ListingsError error={myListingsError} onRetry={reloadMyListings} />
  const listing = myListings.find((item) => item.id === listingId && !item.removed)
  const room = listing?.rooms.find((item) => String(item.id) === roomId)
  if (!listing || (roomId !== 'new' && !room)) return <StatusPage status={404} embedded heading="Room unavailable" action={<Link className="ui-button ui-button-primary" to="/landlord/availability">Back to Manage Rooms</Link>} />
  return <RoomForm resetForm={() => setRevision((n) => n + 1)} key={`${listingId}/${roomId}/${revision}`} listing={listing} room={room} />
}
