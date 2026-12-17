import FloatingSelect from '../../components/ui/FloatingSelect'
import { ArrowLeft, Copy, ImagePlus, Star, X } from 'lucide-react'
import { formatDate } from '../../data/mockData'
import { heldBedErrors, INVENTORY_PAGE_SIZE } from './propertyInventory'
import usePropertyEdits, { focusPropertyError } from './usePropertyEdits'
import './property-workspace.css'
import StatusPage from '../StatusPage'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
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
import { roomTemplate } from './roomTemplate'

function RoomForm({ listing, room, resetForm }) {
  const { saveRoom, updateStay, startConversation, incomingReservations, incomingReservationsReady, incomingReservationsError, reloadIncomingReservations } = useData()
  const navigate = useNavigate()
  const { state } = useLocation()
  const propertyRooms = '/landlord/availability?property=' + encodeURIComponent(listing.id)
  const back = typeof state?.inventorySearch === 'string'
    ? '/landlord/availability?' + new URLSearchParams(state.inventorySearch)
    : propertyRooms
  const backState = { restoreScrollKey: state?.inventoryKey }
  const toast = useToast()
  const [original] = useState(room)
  const [fields, setFields] = useState(() => [room ? formRoom(room) : roomTemplate(listing.rooms)])
  const [template, setTemplate] = useState('')
  const [detailsEdited, setDetailsEdited] = useState(false)
  const [photos, setPhotos] = useState(() => room?.gallery?.map(({ id, path }) => ({ id, src: backendFileUrl(path) })) ?? (room?.photos ?? []).map((src) => ({ src })))
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const people = incomingReservations.filter((r) => r.status === 'Approved' && r.listingId === listing.id && r.roomId === room?.id)
  const [dirty, setDirty] = useState(false)
  const markSaved = usePropertyEdits(dirty)
  const otherRooms = listing.rooms.filter((item) => item.id !== room?.id)
  function editRoom(next) {
    setDirty(true)
    setDetailsEdited(true)
    setFields(next)
    if (Object.keys(errors).length) setErrors({ ...roomErrors(next, otherRooms), ...heldBedErrors(next, incomingReservations, listing.id) })
  }

  function copyRoom(event) {
    const id = event.target.value
    const source = listing.rooms.find((item) => String(item.id) === id)
    if (detailsEdited && !window.confirm('Replace the type, rent, bed capacity and move-in charges you entered?')) return
    setTemplate(id)
    const { type, rent, capacity, moveInCosts } = roomTemplate(listing.rooms, source)
    editRoom([{ ...fields[0], type, rent, capacity, moveInCosts }])
    setDetailsEdited(false)
  }

  async function move(person, action) {
    if (action === 'no_show') {
      const detail = person.stayStatus === 'reserved' ? (room.isOpen ? 'Their reserved bed will reopen.' : 'Their hold will be released. The room will stay closed.') : 'This older approval has no tracked bed hold. Check the room count separately.'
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
    if (!files.length) return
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
    const invalid = { ...roomErrors(fields, otherRooms), ...heldBedErrors(fields, incomingReservations, listing.id) }
    setErrors(invalid)
    if (Object.keys(invalid).length) return focusPropertyError()
    setBusy(true)
    try {
      const result = await saveRoom(listing, original, roomValues(fields[0]), photos)
      if (!result.ok) {
        setErrors(result.fields ?? {})
        setMessage(result.error)
        focusPropertyError()
        return
      }
      toast(original ? 'Room updated.' : 'Room added.')
      markSaved()
      if (room) {
        navigate(back, { state: backState })
      } else {
        // The API returns the saved inventory in display order. The demo appends locally.
        const index = result.listing?.rooms.findIndex((item) => item.id === result.roomId) ?? listing.rooms.length
        const page = 1 + Math.floor(Math.max(0, index) / INVENTORY_PAGE_SIZE)
        const view = new URLSearchParams(state?.inventorySearch).get('view') === 'list' ? `&view=list&page=${page}` : ''
        navigate(`${propertyRooms}${view}#inventory-${result.roomId}`, { replace: true })
      }
    } finally {
      setBusy(false)
    }
  }

  async function messageBoarder(person) {
    const result = await startConversation({ listing, boarderId: person.boarderId, boarderDbId: person.boarderDbId, boarderName: person.boarder, landlordName: person.landlordName })
    if (result.ok) navigate(`/landlord/messages/${result.id}`)
    else toast(result.error, 'error')
  }

  return <div className="property-workspace property-editor">
    <PageHeader back={<Link to={back} state={backState} className="property-back overview-date"><ArrowLeft size={16} aria-hidden="true" />Manage Rooms</Link>} title={room ? `Edit ${room.name}` : 'Add room'} subtitle={listing.name} />
    <div className={room ? 'room-editor-grid' : 'room-editor-grid room-create'}>
    <form onSubmit={submit}>
      <fieldset disabled={busy} className="tw:grid tw:gap-4">
        {!room && listing.rooms.length > 0 && <div className="room-template">
          <strong><Copy size={17} aria-hidden="true" />Copy room details</strong>
          <p>Copy the room type, rent, bed capacity and move-in charges. Photos and occupants stay separate.</p>
          <FloatingSelect id="room-template" label="Use details from" value={template} onChange={copyRoom}>
            <option value="">Start from scratch</option>
            {listing.rooms.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </FloatingSelect>
        </div>}
        <section className="ui-panel property-pad">
          <h2 className="overview-title tw:mb-3">Room information</h2>
          {room && <p className="ui-small tw:text-muted">Beds taken include walk-ins and approved stays. Manage approved stays under Approved boarders.</p>}
          <RoomsEditor single rooms={fields} errors={errors} onChange={editRoom} />
        </section>
        <section className="ui-panel property-pad">
          <h2 className="overview-title tw:mb-3">Room photos</h2>
          <p className="ui-small tw:text-muted">Lead with a clear view of the bed and storage. Add up to five photos, 10 MB each.</p>
          <div className="room-photo-grid">
            {photos.map((photo, index) => (
              <div key={photo.id ?? `new-${index}`} className="photo-tile">
                <div className="ui-media"><img src={photo.src} alt={`Room photo ${index + 1}`} /></div>
                {index === 0 && <span className="ui-tag ui-solid-dark tw:absolute tw:top-2 tw:start-2">Cover</span>}
                <div className="tile-actions">
                  {index > 0 && (
                    <button type="button" className="ui-button ui-button-light" aria-label={`Make photo ${index + 1} the cover`}
                      onClick={() => { setDirty(true); setPhotos([photo, ...photos.filter((_, i) => i !== index)]) }}>
                      <Star size={16} aria-hidden="true" />
                    </button>
                  )}
                  <button type="button" className="ui-button ui-button-light" aria-label={`Remove photo ${index + 1}`}
                    onClick={() => { setDirty(true); setPhotos(photos.filter((_, i) => i !== index)) }}>
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
            {photos.length < 5 && (
              <label className="photo-add">
                <span><ImagePlus size={19} aria-hidden="true" /> Add photos ({photos.length}/5)</span>
                <input className="tw:sr-only" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={addPhotos} />
              </label>
            )}
          </div>
        </section>
        {message && <p role="alert" className="ui-notice ui-notice-danger">{message}</p>}
        <div className="room-entry-actions">
          <button className="ui-button ui-button-primary">{busy ? 'Working…' : room ? 'Save room changes' : 'Add room'}</button>
          {!busy && <Link to={back} state={backState}>Cancel</Link>}
        </div>
      </fieldset>
    </form>
    {room && <section className="ui-panel property-pad room-people"><h2 className="overview-title tw:mb-3">Approved boarders</h2>
      {dirty && <p className="ui-small ui-notice ui-notice-primary">Save your room edits before recording a move.</p>}
      {incomingReservationsError ? (
        <div role="alert" className="ui-small">{incomingReservationsError}
          <button type="button" className="ui-button ui-button-secondary" onClick={reloadIncomingReservations}>Try again</button>
        </div>
      ) : (!incomingReservationsReady ? 'Loading boarders…' : people.length === 0 ? 'No approved boarders for this room.' :
        people.map((person) => <div className="tw:flex tw:items-center tw:flex-wrap tw:gap-2 tw:border-t tw:py-4 ui-small" key={person.id}>
          <Avatar person={{ name: person.boarder, avatar: person.boarderAvatar }} /><div className="tw:grow tw:min-w-0"><strong>{person.boarder}</strong><small className="tw:block">{person.boarderEmail}</small>
            <small className="tw:block tw:mb-2">{person.moveIn ? 'Requested arrival · ' + formatDate(person.moveIn) : 'Arrival date to confirm'}</small>
            <span className="workspace-status" data-state={person.stayStatus === 'moved_in' ? 'live' : person.stayStatus === 'moved_out' ? 'full' : 'review'}>
              {person.stayStatus === 'moved_in' ? 'Moved in' : person.stayStatus === 'moved_out' ? 'Moved out' : person.stayStatus === 'reserved' ? 'Bed reserved' : 'Awaiting move-in'}
            </span></div>
          {person.stayStatus !== 'moved_out' && <button className="ui-button ui-button-secondary ui-button-small" disabled={busy || dirty}
            onClick={() => move(person, person.stayStatus === 'moved_in' ? 'move_out' : 'move_in')}>
            {person.stayStatus === 'moved_in' ? 'Mark moved out' : 'Mark moved in'}
          </button>}
          {!['moved_in', 'moved_out'].includes(person.stayStatus) && <button className="ui-button ui-button-danger-outline ui-button-small" disabled={busy || dirty}
            onClick={() => move(person, 'no_show')}>Cancel as no-show</button>}
          <button className="ui-button ui-button-secondary ui-button-small" onClick={() => messageBoarder(person)}>Message</button>
        </div>))}
    </section>}
    </div>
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
