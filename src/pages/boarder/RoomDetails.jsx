import StatusPage from '../StatusPage'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, BedSingle, CalendarCheck, CalendarRange, CircleHelp, DoorOpen, GraduationCap, Link2, LoaderCircle, LocateFixed, LogIn, MapPin, MessageCircle, Navigation, Phone, SearchX, Wallet } from 'lucide-react'
import { publicUrl } from '../../config/base'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useRequireBoarder, useSitePaths } from '../../context/SitePaths'
import { useToast } from '../../context/ToastContext'
import { BAYBAY_CENTER, distanceKm, formatDistance, formatPeso, rentLabel, SHARED_ROOM_TYPES, UTILITIES, VSU_COORDS } from '../../data/mockData'
import { moveInTotal, sameReservationTerms } from '../../data/moveInCosts'
import useMyLocation from '../../components/map/useMyLocation'
import PhotoGallery from '../../components/listings/PhotoGallery'
import LivingHere, { IncludedUtilities } from '../../components/listings/LivingHere'
import { FavoriteButton, FeatureList } from '../../components/listings/RoomCard'
import { MoveInCost } from '../../components/listings/RuleChips'
import ReviewsSection from '../../components/reviews/ReviewsSection'
import RoomDirectory from '../../components/listings/RoomDirectory'
import RoomProfile from './RoomProfile'
import useListingRooms from '../../components/listings/useListingRooms'
import { freeSlotsOf, reservationRoom } from '../../data/rooms'
import { activeReservationFor, awaitingMoveIn, latestMoveIn, manilaDate, moveInMessage, reservationLink } from '../../data/reservations'
import ReservationReceipt from '../../components/reservations/ReservationReceipt'
import { RatingBadge } from '../../components/reviews/Stars'
import Avatar from '../../components/ui/Avatar'
import CopyButton from '../../components/ui/CopyButton'
import { SelectField, TextArea, TextField } from '../../components/ui/form'
import { ListingsError } from '../../components/listings/ListingsStatus'
import { EmptyState, Notice } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'
import useListingScroll from './useListingScroll'
import MobileReservationBar from './MobileReservationBar'

const MapView = lazy(() => import('../../components/map/MapView'))

const DETAIL_SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'rooms', label: 'Rooms' },
  { id: 'stay-terms', label: 'Stay terms' },
  { id: 'location', label: 'Location' },
  { id: 'reviews', label: 'Reviews' },
]

function SectionLink({ section, ...props }) {
  const { pathname, search, state } = useLocation()
  return <Link state={state} to={{ pathname, search, hash: `#${section}` }} {...props} />
}

// Shown instead of the reservation form to guests and landlord accounts.
function SignInToReserve({ isFull }) {
  const { user } = useAuth()
  const location = useLocation()
  const from = location.pathname + location.search

  if (user) return <Notice tone="info">Sign in with a boarder account to request a room.</Notice>
  if (isFull) return null

  return (
    <div className="d-flex flex-column gap-2">
      <Link to="/login" state={{ from, role: 'boarder' }} className="btn btn-primary w-100">
        <LogIn size={16} aria-hidden="true" />
        Sign in to request a room
      </Link>
      <Link to="/signup" state={{ from, role: 'boarder' }} className="btn btn-outline-secondary w-100">
        Create a free account
      </Link>
    </div>
  )
}

function BookingCard({ listing, rooms, owner, freeBeds, onMessage, headingRef, active, requestedRoomId, fixedRoom }) {
  const { user } = useAuth()
  const arrangeArrival = awaitingMoveIn(active)
  const isFull = freeBeds === 0
  const isBoarder = user?.role === 'boarder'
  const featured = fixedRoom ?? (!isBoarder && reservationRoom(rooms.rooms, requestedRoomId))

  return (
    <aside className="room-details-booking">
      <section className="card room-details-booking-card" id="reservation" aria-labelledby="booking-heading">
        <div className="card-body">
          <h2 ref={headingRef} id="booking-heading" className="h5" tabIndex={-1}>{active ? 'Your reservation at this property' : 'Request a room'}</h2>
          {!active && (
            <>
              <p className="small text-body-secondary mb-1">
                <span className="fs-3 fw-bold text-body">{featured ? formatPeso(featured.rent) : rentLabel(listing)}</span> / month
              </p>
              {(!isBoarder || isFull) && featured && !rooms.loading && <MoveInCost room={featured} detailed showRoomName className="mb-2" />}
              <p className="small text-body-secondary mb-3">
                {isFull ? 'No beds available right now' : fixedRoom ? fixedRoom.name : <SectionLink section="rooms">View available rooms</SectionLink>}
              </p>
            </>
          )}
          {isBoarder ? (
            <ReservePanel key={JSON.stringify([listing.id, requestedRoomId])} listing={listing} rooms={rooms} active={active} requestedRoomId={requestedRoomId} />
          ) : (
            <SignInToReserve isFull={isFull} />
          )}

          <div className="booking-contact">
            <div className="d-flex align-items-center gap-3 mb-3">
              <Avatar person={owner} className="avatar-soft flex-shrink-0" />
              <div className="flex-grow-1">
                <p className="fw-semibold small mb-0">{owner.name}</p>
                <p className="text-xs text-body-secondary mb-0">Landlord</p>
                {owner.phone && <p className="text-xs text-body-secondary mb-0">{owner.phone}</p>}
              </div>
              {owner.phone && (
                <a href={`tel:${owner.phone.replace(/\s/g, '')}`} className="small text-nowrap">
                  <Phone size={14} aria-hidden="true" className="me-1" />
                  Call
                </a>
              )}
            </div>
            <button type="button" className={`btn ${arrangeArrival ? 'btn-primary' : 'btn-outline-secondary'} w-100`} onClick={() => onMessage(moveInMessage(active))}>
              <MessageCircle size={16} aria-hidden="true" />
              {arrangeArrival ? 'Arrange move-in' : 'Message landlord'}
            </button>
            {owner.phone && <CopyButton text={owner.phone} copiedMessage="Number copied." className="btn btn-link btn-sm w-100 mt-1">Copy number</CopyButton>}
          </div>
        </div>
      </section>
    </aside>
  )
}

// A boarder's request for one of the rooms with a free bed, or their request in progress.
function ReservePanel({ listing, rooms, active, requestedRoomId }) {
  const { myReservationsReady, createReservation, setReservationStatus } = useData()
  const [roomId, setRoomId] = useState('')
  const [moveIn, setMoveIn] = useState('')
  const [todayIso, setTodayIso] = useState(manilaDate)
  useEffect(() => {
    let timer
    function refreshDate() {
      clearTimeout(timer)
      const now = Date.now()
      const today = manilaDate(now)
      setTodayIso(today)
      const nextMidnight = Date.parse(today + 'T00:00:00+08:00') + 86400000
      timer = setTimeout(refreshDate, nextMidnight - now)
    }
    refreshDate()
    window.addEventListener('focus', refreshDate)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', refreshDate)
    }
  }, [])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const openRooms = rooms.rooms.filter((room) => freeSlotsOf(room) > 0)
  const room = reservationRoom(openRooms, roomId || requestedRoomId)

  // Keep the quote the boarder saw while filling out the form, even across catalog refreshes.
  const [quote, setQuote] = useState(null)
  const changed = room && quote && !sameReservationTerms(quote, room)

  async function handleSubmit(event) {
    event.preventDefault()
    if (!room) return setError('Choose a room.')
    if (changed) return
    if (!moveIn) return setError('Choose your preferred move-in date.')
    const today = manilaDate()
    if (moveIn < today) return setError('The move-in date can’t be in the past.')
    if (moveIn > latestMoveIn(today)) return setError('Choose a date within the next year.')
    setBusy(true)
    const result = await createReservation({ listing, room, moveIn, message: message.trim() })
    setBusy(false)
    if (result.code === 'terms_changed') {
      setQuote(room)
      rooms.retry?.()
    }
    if (!result.ok) return setError(result.fields?.moveIn ?? result.error)
    setQuote(null)
    setError('')
    setMessage('')
    toast('Reservation request sent! You’ll be notified when the landlord responds.')
  }

  async function cancel() {
    setBusy(true)
    const result = await setReservationStatus(active, 'Cancelled')
    setBusy(false)
    toast(result.ok ? 'Reservation request cancelled.' : result.error, result.ok ? 'info' : 'error')
  }

  return (
    <>
      {active ? (
        <div className="d-flex flex-column gap-3">
          <div className="border rounded-3 p-3">
            <ReservationReceipt reservation={active}>
              <span className="fw-semibold">Reservation details</span>
            </ReservationReceipt>
          </div>
          <Link to={reservationLink(active.id)} className={`btn ${active.status === 'Approved' ? 'btn-outline-secondary' : 'btn-primary'} w-100`}>
            View my reservations
          </Link>
          {active.status === 'Pending' && (
            <button type="button" onClick={cancel} className="btn btn-outline-danger w-100" disabled={busy}>
              Cancel request
            </button>
          )}
        </div>
      ) : rooms.loading || !myReservationsReady ? (
        <div className="placeholder-glow" aria-busy="true" aria-label="Loading reservation options">
          <span className="placeholder col-12 rounded-3" />
        </div>
      ) : rooms.error ? (
        <p className="small text-body-secondary mb-0">{rooms.error}</p>
      ) : !openRooms.length ? null : (
        <form onSubmit={handleSubmit} onChange={(event) => { if (event.target.id !== 'room' && !quote && room) setQuote(room) }} noValidate className="d-flex flex-column gap-3">
          {!room && <Notice tone="error">The selected room is no longer available. Choose another room to continue.</Notice>}
          <SelectField id="room" label="Room" value={room ? String(room.id) : ''} onChange={(event) => {
            setRoomId(event.target.value)
            setQuote(reservationRoom(openRooms, event.target.value))
            setError('')
          }}>
            {!room && <option value="" disabled>Choose another room</option>}
            {openRooms.map((item) => {
              const free = freeSlotsOf(item)
              return (
                <option key={item.id} value={String(item.id)}>
                  {item.name} · {item.type} · {formatPeso(item.rent)} · {free} free {free === 1 ? 'bed' : 'beds'}
                </option>
              )
            })}
          </SelectField>
          {room && <MoveInCost room={room} detailed />}
          <TextField id="move-in" label="Preferred move-in date" type="date" min={todayIso} max={latestMoveIn(todayIso)} value={moveIn} onChange={(event) => setMoveIn(event.target.value)} />
          <TextArea
            id="message"
            label="Message to landlord (optional)"
            placeholder="Introduce yourself, e.g. school, course and how long you plan to stay."
            maxLength={500}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
          {changed ? (
            <div role="alert" className="alert alert-warning mb-0">
              <p>The room or its terms changed. Your previous selection was {quote.name} at {formatPeso(quote.rent)} per month. Check the new rent and move-in costs above.</p>
              <button type="button" className="btn btn-sm btn-outline-dark" onClick={() => { setQuote(room); setError('') }}>Accept updated terms</button>
            </div>
          ) : error && <Notice tone="error">{error}</Notice>}
          <button type="submit" className="btn btn-primary w-100" disabled={busy || !room || changed}>
            {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <CalendarCheck size={16} aria-hidden="true" />}
            {busy ? 'Sending…' : 'Request reservation'}
          </button>
          <p className="text-xs text-body-secondary text-center mb-0">You won’t be charged. The landlord confirms availability first.</p>
        </form>
      )}
    </>
  )
}

function LocationCard({ listing }) {
  const { position, locating, locate } = useMyLocation()
  const [showMe, setShowMe] = useState(false)
  const [mapReady, setMapReady] = useState(() => typeof IntersectionObserver === 'undefined')
  const mapRegion = useRef(null)
  useEffect(() => {
    if (mapReady) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setMapReady(true)
    }, { rootMargin: '300px 0px' })
    observer.observe(mapRegion.current)
    return () => observer.disconnect()
  }, [mapReady])

  const me = showMe ? position : null
  const markers = useMemo(
    () => [
      { id: listing.id, coords: listing.coords, label: listing.name, active: true },
      ...(me ? [{ id: 'me', kind: 'me', coords: me, label: 'You are here' }] : []),
    ],
    [listing.id, listing.coords, listing.name, me],
  )
  const places = [
    { icon: GraduationCap, label: 'Visayas State University', distance: distanceKm(listing.coords, VSU_COORDS) },
    { icon: MapPin, label: 'Baybay town center', distance: distanceKm(listing.coords, BAYBAY_CENTER) },
    ...(me ? [{ icon: LocateFixed, label: 'From where you are', distance: distanceKm(listing.coords, me) }] : []),
  ]
  const [lat, lng] = listing.coords

  return (
    <section className="room-details-section" id="location">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h2 className="h5 fw-bold mb-0">Location</h2>
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className={`btn btn-sm ${me ? 'btn-primary' : 'btn-outline-secondary'}`}
            aria-pressed={Boolean(me)}
            disabled={locating}
            onClick={() => (me ? setShowMe(false) : position ? setShowMe(true) : locate(() => setShowMe(true)))}
          >
            {locating ? <LoaderCircle size={14} className="spin" aria-hidden="true" /> : <LocateFixed size={14} aria-hidden="true" />}
            {locating ? 'Finding you…' : me ? 'Hide my location' : 'Show my location'}
          </button>
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-outline-secondary"
          >
            <Navigation size={14} aria-hidden="true" />
            Get directions
          </a>
        </div>
      </div>
      <div ref={mapRegion}>
        {mapReady ? (
          <Suspense fallback={<div className="map-shell" style={{ height: '16rem' }} aria-busy="true" aria-label="Loading map" />}>
            <MapView markers={markers} style={{ height: '16rem' }} label={`Map showing ${listing.name}`} />
          </Suspense>
        ) : (
          <div className="map-shell" style={{ height: '16rem' }} aria-hidden="true" />
        )}
      </div>
      <ul className="list-unstyled row g-2 small mt-2 mb-0">
        {places.map(({ icon: Icon, label, distance }) => (
          <li key={label} className={places.length === 3 ? 'col-sm-4' : 'col-sm-6'}>
            <div className="fact-tile d-flex align-items-center gap-2 h-100">
              <Icon size={16} className="text-primary flex-shrink-0" aria-hidden="true" />
              <span className="flex-grow-1">{label}</span>
              <strong className="text-nowrap">{formatDistance(distance)}</strong>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-xs text-body-secondary mt-2 mb-0">Straight-line distance. The pin shows the approximate location. Your location stays on this device.</p>
    </section>
  )
}

// Each room with its own type, rent and free slots (from MySQL).
function RoomsList({ rooms: state, canRequest, listingPath }) {
  return (
    <section className="room-details-section" id="rooms">
      <div className="d-flex flex-wrap align-items-baseline justify-content-between gap-2 mb-3">
        <h2 className="h5 fw-bold mb-0">Rooms</h2>
        {!state.loading && !state.error && state.rooms.length > 0 && (
          <span className="small text-body-secondary">
            {state.rooms.filter((room) => freeSlotsOf(room) > 0).length} of {state.rooms.length} with a free bed
          </span>
        )}
      </div>
      {state.loading ? (
        <div className="placeholder-glow" aria-busy="true">
          <span className="placeholder col-12 rounded" style={{ height: '6rem' }} />
        </div>
      ) : state.error ? (
        <p className="small text-body-secondary mb-0">{state.error}</p>
      ) : state.rooms.length === 0 ? (
        <p className="small text-body-secondary mb-0">The landlord hasn’t listed any rooms yet.</p>
      ) : (
        <>
          <RoomDirectory rooms={state.rooms} listingPath={listingPath} />
          {canRequest && <SectionLink section="reservation" className="btn btn-sm btn-outline-secondary mt-3">Reservation options</SectionLink>}
        </>
      )}
    </section>
  )
}

// Questions for things the listing leaves open, so boarders know what to ask before visiting.
function questionsFor(listing) {
  const missingBills = UTILITIES.filter((name) => !listing.utilities.some((utility) => utility.name === name))
  const openRooms = (listing.roomOptions ?? listing.rooms ?? []).filter((room) => (room.freeSlots ?? freeSlotsOf(room)) > 0)
  return [
    (!openRooms.length || openRooms.some((room) => moveInTotal(room) === null)) && 'What will I need to pay at move-in?',
    missingBills.length > 0 && `How are ${missingBills.map((name) => name.toLowerCase()).join(', ')} paid for?`,
    !listing.curfew && 'Is there a gate-closing time at night?',
    SHARED_ROOM_TYPES.includes(listing.roomType) && 'How many boarders share each room right now?',
    listing.availableRooms === 0 ? 'When is the next room or slot expected to open?' : 'Can I visit and see the room before reserving?',
  ].filter(Boolean)
}

function WorthAsking({ listing, onAsk }) {
  return (
    <section className="room-details-section">
      <h2 className="d-flex align-items-center gap-2 h5 fw-semibold mb-1">
        <CircleHelp size={18} className="text-primary" aria-hidden="true" />
        Worth asking the landlord
      </h2>
      <p className="small text-body-secondary mb-3">Things this listing doesn’t say. Tap one to send it as a message.</p>
      <div className="d-flex flex-column gap-2">
        {questionsFor(listing).map((question) => (
          <button key={question} type="button" className="btn btn-outline-secondary text-start justify-content-start fw-normal" onClick={() => onAsk(question)}>
            <MessageCircle size={16} className="text-primary flex-shrink-0" aria-hidden="true" />
            {question}
          </button>
        ))}
      </div>
    </section>
  )
}

export default function RoomDetails() {
  const { listingId, roomId } = useParams()
  const [params] = useSearchParams()
  const { state } = useLocation()
  const requestedRoomId = params.get('room')
  const bookingHeading = useRef(null)
  const navigate = useNavigate()
  const { user } = useAuth()
  const paths = useSitePaths()
  const requireBoarder = useRequireBoarder()
  const toast = useToast()
  const { myReservations, myReservationsReady, publicListings, listingsReady, listingsError, reloadListings, favorites, toggleFavorite, recordView, ownerOf, ratingOf, startConversation } = useData()
  const listing = publicListings.find((item) => item.id === listingId)
  const rooms = useListingRooms(listing)
  const { rootRef, currentSection } = useListingScroll(!roomId && listingsReady && !listingsError ? listing?.id : null, DETAIL_SECTIONS)

  // Once per listing opened (the data reloads every minute, which mustn't count again).
  const viewed = useRef(null)
  useEffect(() => {
    if (!listing || viewed.current === listing.id) return
    viewed.current = listing.id
    recordView(listing.id)
  }, [listing, recordView])

  if (!listingsReady) return <PageSkeleton />
  if (listingsError) return <ListingsError error={listingsError} onRetry={reloadListings} />
  if (!listing) {
    return (
      <StatusPage status={404} embedded
        heading="This listing isn’t available"
        message="It may have been removed or is still waiting for approval."
        action={
          <Link to={{ pathname: paths.browse, search: state?.browseSearch }} state={{ restoreScrollKey: state?.browseKey }} className="btn btn-primary">
            Browse rooms
          </Link>
        }
      />
    )
  }

  const owner = ownerOf(listing)
  const freeBeds = rooms.loading || rooms.error ? listing.availableSlots : rooms.rooms.reduce((total, room) => total + freeSlotsOf(room), 0)
  const active = activeReservationFor(myReservations, listing.id)
  const availableOptions = (rooms.loading || rooms.error ? listing.roomOptions ?? [] : rooms.rooms)
    .filter((room) => (room.freeSlots ?? freeSlotsOf(room)) > 0)
  const preferredRoom = availableOptions.find((room) => String(room.id) === requestedRoomId)
  const availableRent = preferredRoom?.rent ?? (availableOptions.length ? Math.min(...availableOptions.map((room) => room.rent)) : null)
  const minimumStay = listing.minimumStayMonths
  const facts = [
    { icon: Wallet, label: 'Monthly rent', value: rentLabel(listing) },
    { icon: DoorOpen, label: 'Rooms', value: listing.totalRooms },
    { icon: BedSingle, label: 'Open beds', value: freeBeds },
    { icon: CalendarRange, label: 'Minimum stay', value: minimumStay ? `${minimumStay} ${minimumStay === 1 ? 'month' : 'months'}` : 'No minimum' },
  ]
  // The public address of this listing, whichever page it was opened from.
  const shareUrl = new URL(publicUrl(`rooms/${listing.id}`), window.location.origin).href

  async function messageLandlord(draft) {
    if (!requireBoarder('message the landlord')) return
    const result = await startConversation({ listing, boarderId: user.id, boarderName: user.name, landlordName: owner.name })
    if (!result.ok) return toast(result.error, 'error')
    navigate(`/boarder/messages/${result.id}`, { state: draft ? { draft } : undefined })
  }

  if (roomId) {
    if (rooms.loading) return <PageSkeleton />
    if (rooms.error) return <EmptyState icon={SearchX} title="Room details couldn’t be loaded" body={rooms.error} action={<button className="btn btn-primary" onClick={rooms.retry}>Try again</button>} />
    const room = rooms.rooms.find((item) => String(item.id) === roomId)
    if (!room) return <StatusPage status={404} embedded heading="Room unavailable" message="Check the other rooms at this boarding house." action={<Link className="btn btn-primary" to={`${paths.room(listing.id)}#rooms`}>View rooms</Link>} />
    return <RoomProfile listing={listing} room={room}>
      <BookingCard listing={listing} rooms={{ ...rooms, rooms: [room] }} fixedRoom={room} freeBeds={freeSlotsOf(room)}
        owner={owner} onMessage={active ? messageLandlord : (draft) => messageLandlord(draft ?? `Hi, I’d like to ask about ${room.name} at ${listing.name}.`)}
        headingRef={bookingHeading} active={active} requestedRoomId={roomId} />
    </RoomProfile>
  }

  return (
    <div ref={rootRef} className="room-details">
      <header className="room-details-header">
        <Link to={{ pathname: paths.browse, search: state?.browseSearch }} state={{ restoreScrollKey: state?.browseKey }} className="room-details-back d-inline-flex align-items-center gap-1 small fw-medium mb-3">
          <ArrowLeft size={16} aria-hidden="true" />
          {paths.isPublic ? 'Back to all places' : 'Back to browse'}
        </Link>

        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
          <div>
            <h1 className="room-details-title mb-2">{listing.name}</h1>
            <p className="d-flex align-items-start gap-2 small text-body-secondary mb-3">
              <MapPin size={16} className="flex-shrink-0" aria-hidden="true" />
              {[listing.address, listing.area, listing.city].filter(Boolean).join(', ')}
            </p>
            <div className="d-flex flex-wrap align-items-center gap-3">
              <span className={`badge rounded-pill ${freeBeds ? 'bg-success-subtle text-success-emphasis' : 'bg-secondary-subtle text-secondary-emphasis'}`}>
                {freeBeds ? `${freeBeds} ${freeBeds === 1 ? 'bed' : 'beds'} available` : 'No beds available'}
              </span>
              <SectionLink section="reviews" className="text-decoration-none">
                <RatingBadge rating={ratingOf(listing.id)} />
              </SectionLink>
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <FavoriteButton listing={listing} isFavorite={favorites.includes(listing.id)} onToggle={toggleFavorite} className="border flex-shrink-0" />
            <CopyButton text={shareUrl} icon={Link2} copiedMessage="Link copied. Share it with a friend." className="btn btn-sm btn-outline-secondary">
              Copy link
            </CopyButton>
          </div>
        </div>
      </header>

      <PhotoGallery key={listing.id} listing={listing} layout="wide" />

      <nav className="room-details-nav" aria-label="Listing sections">
        {DETAIL_SECTIONS.map(({ id, label }) => (
          <SectionLink key={id} section={id} aria-current={currentSection === id ? 'location' : undefined}>
            {label}
          </SectionLink>
        ))}
      </nav>

      <div className="room-details-grid">
        <div className="room-details-overview" id="overview">
          <dl className="room-details-facts mb-0" aria-label="Listing at a glance">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="room-details-stat">
                <Icon size={16} className="text-primary" aria-hidden="true" />
                <dt className="text-xs fw-normal text-body-secondary mt-1">{label}</dt>
                <dd className="room-details-stat-value fw-semibold mb-0">{value}</dd>
              </div>
            ))}
          </dl>

          <section className="room-details-section">
            <h2 className="h5 fw-bold mb-2">About this place</h2>
            <p className="small mb-3">{listing.description || 'No description yet.'}</p>
            {listing.amenities.length > 0 && <FeatureList features={listing.amenities} className="small" iconSize={16} />}
            <div className="mt-4">
              <h3 className="h6 fw-semibold mb-2">What’s included</h3>
              <IncludedUtilities listing={listing} tiles />
            </div>
          </section>
        </div>

        <BookingCard
          listing={listing}
          rooms={rooms}
          freeBeds={freeBeds}
          owner={owner}
          onMessage={messageLandlord}
          headingRef={bookingHeading}
          active={active}
          requestedRoomId={requestedRoomId}
        />

        <div className="room-details-sections">
          <RoomsList listingPath={paths.room(listing.id)} rooms={rooms} canRequest={freeBeds > 0 && (!user || user.role === 'boarder')} />
          <LivingHere listing={listing} title="Stay terms" id="stay-terms" showUtilities={false} plain />
          <LocationCard listing={listing} />
          <ReviewsSection listing={listing} />
          <WorthAsking listing={listing} onAsk={messageLandlord} />
        </div>
      </div>
      {(!user || (user.role === 'boarder' && myReservationsReady)) && (
        <MobileReservationBar key={listing.id} headingRef={bookingHeading} availableRent={availableRent} active={active} />
      )}
    </div>
  )
}
