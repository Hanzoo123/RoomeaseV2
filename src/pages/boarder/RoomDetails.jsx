import StatusPage from '../StatusPage'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BedDouble, BedSingle, CalendarCheck, CalendarRange, CircleHelp, ClipboardList, DoorOpen, GraduationCap, House, LoaderCircle, LocateFixed, LogIn, MapPin, MessageCircle, Navigation, Phone, SearchX, Star, Wallet } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useRequireBoarder, useSitePaths } from '../../context/SitePaths'
import { useToast } from '../../context/ToastContext'
import { BAYBAY_CENTER, distanceKm, formatDistance, formatPeso, SHARED_ROOM_TYPES, UTILITIES, VSU_COORDS } from '../../data/mockData'
import { moveInTotal, sameReservationTerms } from '../../data/moveInCosts'
import useMyLocation from '../../components/map/useMyLocation'
import PhotoGallery from '../../components/listings/PhotoGallery'
import LivingHere, { IncludedUtilities } from '../../components/listings/LivingHere'
import { FeatureList } from '../../components/listings/RoomCard'
import { MoveInCost } from '../../components/listings/RuleChips'
import ReviewsSection from '../../components/reviews/ReviewsSection'
import RoomDirectory from '../../components/listings/RoomDirectory'
import RoomProfile from './RoomProfile'
import useListingRooms from '../../components/listings/useListingRooms'
import { freeSlotsOf, lowestAvailableRoom, reservationRoom } from '../../data/rooms'
import { activeReservationFor, awaitingMoveIn, latestMoveIn, manilaDate, moveInMessage, reservationLink } from '../../data/reservations'
import CancelRequest from '../../components/reservations/CancelRequest'
import ReservationReceipt from '../../components/reservations/ReservationReceipt'
import Avatar from '../../components/ui/Avatar'
import CopyButton from '../../components/ui/CopyButton'
import { SelectField, TextArea, TextField } from '../../components/ui/form'
import { ListingsError } from '../../components/listings/ListingsStatus'
import { EmptyState, Notice } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'
import useListingScroll from './useListingScroll'
import MobileReservationBar from './MobileReservationBar'
import { ListingHeader, ListingFacts, SectionLink, SectionNav } from './ListingParts'
import '../../styles/room-view.css'
import './workspace-details.css'

const MapView = lazy(() => import('../../components/map/MapView'))

const DETAIL_SECTIONS = [
  { id: 'overview', label: 'Overview', icon: House },
  { id: 'rooms', label: 'Rooms', icon: BedDouble },
  { id: 'stay-terms', label: 'Rules', icon: ClipboardList },
  { id: 'location', label: 'Location', icon: MapPin },
  { id: 'reviews', label: 'Reviews', icon: Star },
]

// Shown instead of the reservation form to guests and landlord accounts.
function SignInToReserve({ unavailable }) {
  const { user } = useAuth()
  const location = useLocation()
  const from = location.pathname + location.search

  if (user) return <Notice tone="info">Sign in with a boarder account to request a room.</Notice>
  if (unavailable) return null

  return (
    <div className="tw:flex tw:flex-col tw:gap-2">
      <Link to="/login" state={{ from, role: 'boarder' }} className="ui-button ui-button-primary tw:w-full">
        <LogIn size={16} aria-hidden="true" />
        Sign in to request a room
      </Link>
      <Link to="/signup" state={{ from, role: 'boarder' }} className="ui-button ui-button-secondary tw:w-full">
        Create a free account
      </Link>
    </div>
  )
}

function BookingCard({ listing, rooms, owner, freeBeds, onMessage, headingRef, active, requestedRoomId, fixedRoom }) {
  const { user } = useAuth()
  const paths = useSitePaths()
  const { state } = useLocation()
  const arrangeArrival = awaitingMoveIn(active)
  const isFull = freeBeds === 0
  const isBoarder = user?.role === 'boarder'
  const { myReservationsReady, myReservationsError } = useData()
  const [roomId, setRoomId] = useState('')
  const featured = fixedRoom ?? reservationRoom(rooms.rooms, roomId || requestedRoomId)
  const unavailable = isFull || !featured

  return (
    <aside className="room-details-booking">
      <section className="ui-panel room-details-booking-card" id="reservation" aria-labelledby="booking-heading">
        <div className="ui-panel-body">
          <div className="booking-summary">
            <h2 ref={headingRef} id="booking-heading" className="ui-title-5" tabIndex={-1}><CalendarCheck size={21} aria-hidden="true" />{active ? 'Your reservation' : fixedRoom && !fixedRoom.isOpen ? 'Requests paused' : isFull ? 'No open beds' : 'Request a room'}</h2>
            {!active && (
              <>
                {featured && <p className="booking-rent ui-small tw:text-muted tw:mb-1">
                  <span className="tw:text-[min(1.75rem,1.3rem+0.6vw)] tw:font-bold tw:text-ink">{formatPeso(featured.rent)}</span> / month
                </p>}
                {!fixedRoom && !isBoarder && featured && moveInTotal(featured) != null && <MoveInCost room={featured} detailed className="tw:mb-2" />}
                <p className="ui-small tw:text-muted tw:mb-4">
                  {fixedRoom && isFull ? (
                    <Link to={{ pathname: paths.room(listing.id), search: state?.houseSearch, hash: '#rooms' }} state={state}>See other rooms</Link>
                  ) : fixedRoom ? <SectionLink section="costs">See move-in costs</SectionLink> : (
                    <SectionLink section="rooms">{featured ? featured.name + ' · View all rooms' : 'Check room availability'}</SectionLink>
                  )}
                </p>
              </>
            )}
          </div>
          {active && fixedRoom && active.roomId && String(active.roomId) !== String(fixedRoom.id) && (
            <p className="ui-small tw:text-muted">Your request at this house is for {active.roomName || 'another room'}.</p>
          )}
          {isBoarder ? (
            <ReservePanel fixedRoom={fixedRoom} roomId={roomId} setRoomId={setRoomId} listing={listing} rooms={rooms} active={active} requestedRoomId={requestedRoomId} />
          ) : (
            <SignInToReserve unavailable={unavailable} />
          )}

          <div className="booking-contact">
            <div className="tw:flex tw:items-center tw:gap-4 tw:mb-4">
              <Avatar person={owner} className="avatar-soft tw:shrink-0" />
              <div className="tw:grow tw:min-w-0">
                <p className="tw:font-semibold ui-small tw:mb-0">{owner.name}</p>
                <p className="text-xs tw:text-muted tw:mb-0">Landlord</p>
                {owner.phone && <p className="text-xs tw:text-muted tw:mb-0">{owner.phone}</p>}
              </div>
              {owner.phone && (
                <a href={`tel:${owner.phone.replace(/\s/g, '')}`} className="ui-small tw:whitespace-nowrap">
                  <Phone size={14} aria-hidden="true" className="tw:me-1" />
                  Call
                </a>
              )}
            </div>
            <button type="button" className={`ui-button ${arrangeArrival ? 'ui-button-primary' : 'ui-button-secondary'} tw:w-full`} onClick={() => onMessage(moveInMessage(active))}>
              <MessageCircle size={16} aria-hidden="true" />
              {arrangeArrival ? 'Arrange move-in' : 'Message landlord'}
            </button>
            {owner.phone && <CopyButton text={owner.phone} copiedMessage="Number copied." className="ui-button ui-button-link ui-button-small tw:w-full tw:mt-1">Copy number</CopyButton>}
          </div>
        </div>
      </section>
      {(!user || (isBoarder && myReservationsReady && !myReservationsError)) && (
        <MobileReservationBar headingRef={headingRef} availableRent={unavailable ? null : featured.rent} active={active} exact={Boolean(fixedRoom || roomId || requestedRoomId)} />
      )}
    </aside>
  )
}

// A boarder's request for one of the rooms with a free bed, or their request in progress.
function ReservePanel({ fixedRoom, roomId, setRoomId, listing, rooms, active, requestedRoomId }) {
  const { myReservationsReady, myReservationsError, reloadMyReservations, createReservation } = useData()
  const [moveIn, setMoveIn] = useState('')
  const [dateError, setDateError] = useState('')
  const dateInput = useRef(null)
  const paths = useSitePaths()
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

  function invalidDate(message) {
    setDateError(message)
    dateInput.current?.focus()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!room) return setError('Choose a room.')
    if (changed) return
    if (!moveIn) return invalidDate('Choose your preferred move-in date.')
    const today = manilaDate()
    if (moveIn < today) return invalidDate('The move-in date can’t be in the past.')
    if (moveIn > latestMoveIn(today)) return invalidDate('Choose a date within the next year.')
    setBusy(true)
    const result = await createReservation({ listing, room, moveIn, message: message.trim() })
    setBusy(false)
    if (result.code === 'terms_changed') {
      setQuote(room)
      rooms.retry?.()
    }
    if (!result.ok && result.fields?.moveIn) return invalidDate(result.fields.moveIn)
    if (!result.ok) return setError(result.error)
    setQuote(null)
    setError('')
    setMessage('')
    toast('Reservation request sent! You’ll be notified when the landlord responds.')
  }

  return (
    <>
      {active ? (
        <div className="tw:flex tw:flex-col tw:gap-4">
          <div className="tw:border tw:rounded-xl tw:p-4">
            <ReservationReceipt reservation={active}>
              <span className="tw:font-semibold">Reservation details</span>
            </ReservationReceipt>
          </div>
          <Link to={reservationLink(active.id)} className={`ui-button ${active.status === 'Approved' ? 'ui-button-secondary' : 'ui-button-primary'} tw:w-full`}>
            View my reservations
          </Link>
          {active.status === 'Pending' && <CancelRequest reservation={active} className="tw:w-full" />}
        </div>
      ) : rooms.loading || !myReservationsReady ? (
        <div className="ui-skeleton-group" aria-busy="true" aria-label="Loading reservation options">
          <span className="ui-skeleton tw:w-full tw:rounded-xl" />
        </div>
      ) : rooms.error || myReservationsError ? (
        <Notice tone="error">
          {rooms.error || myReservationsError}{' '}
          <button className="ui-button ui-button-link" type="button" onClick={rooms.error ? rooms.retry : reloadMyReservations}>Try again</button>
        </Notice>
      ) : !openRooms.length ? null : (
        <form onSubmit={handleSubmit} onChange={(event) => { if (event.target.id !== 'room' && !quote && room) setQuote(room) }} noValidate className="tw:flex tw:flex-col tw:gap-4">
          {!room && <Notice tone="error">The selected room is no longer available. Choose another room to continue.</Notice>}
          {fixedRoom && !paths.isPublic ? (
            <p className="booking-selection">
              <BedDouble size={17} aria-hidden="true" />
              <span><strong>{fixedRoom.name}</strong> · {fixedRoom.type}</span>
            </p>
          ) : (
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
          )}
          {room && <MoveInCost room={room} detailed={Boolean(room.moveInCosts && Object.values(room.moveInCosts).some(Number.isFinite))} className="ui-small" />}
          <TextField id="move-in" ref={dateInput} label="Preferred move-in date" type="date" required error={dateError}
            min={todayIso} max={latestMoveIn(todayIso)} value={moveIn} onChange={(event) => {
              setMoveIn(event.target.value)
              setDateError('')
            }} />
          <TextArea
            id="message"
            label="Message to landlord (optional)"
            placeholder="Introduce yourself, e.g. school, course and how long you plan to stay."
            maxLength={500}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
          {changed ? (
            <div role="alert" className="ui-notice ui-notice-warning tw:mb-0">
              <p>The room or its terms changed. Your previous selection was {quote.name} at {formatPeso(quote.rent)} per month. Check the new rent and move-in costs above.</p>
              <button type="button" className="ui-button ui-button-small ui-button-contrast" onClick={() => { setQuote(room); setError('') }}>Accept updated terms</button>
            </div>
          ) : error && <Notice tone="error">{error}</Notice>}
          <button type="submit" className="ui-button ui-button-primary tw:w-full" disabled={busy || !room || changed}>
            {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <CalendarCheck size={16} aria-hidden="true" />}
            {busy ? 'Sending…' : 'Request reservation'}
          </button>
          <p className="text-xs tw:text-muted tw:text-center tw:mb-0">You won’t be charged. The landlord confirms availability first.</p>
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
      <div className="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2 tw:mb-4">
        <h2 className="ui-title-5 tw:font-bold tw:mb-0"><MapPin aria-hidden="true" />Location</h2>
        <div className="tw:flex tw:flex-wrap tw:gap-2">
          <button
            type="button"
            className={`ui-button ui-button-small ${me ? 'ui-button-primary' : 'ui-button-secondary'}`}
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
            className="ui-button ui-button-small ui-button-secondary"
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
      <ul className="tw:list-none tw:pl-0 ui-grid tw:gutter-2 ui-small tw:mt-2 tw:mb-0">
        {places.map(({ icon: Icon, label, distance }) => (
          <li key={label} className={places.length === 3 ? 'tw:sm:w-1/3' : 'tw:sm:w-1/2'}>
            <div className="fact-tile tw:flex tw:items-center tw:gap-2 tw:h-full">
              <Icon size={16} className="tw:text-action tw:shrink-0" aria-hidden="true" />
              <span className="tw:grow">{label}</span>
              <strong className="tw:whitespace-nowrap">{formatDistance(distance)}</strong>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-xs tw:text-muted tw:mt-2 tw:mb-0">Straight-line distance. The pin shows the approximate location. Your location stays on this device.</p>
    </section>
  )
}

// Each room with its own type, rent and free slots (from MySQL).
function RoomsList({ rooms: state, canRequest, listingPath }) {
  return (
    <section className="room-details-section" id="rooms">
      <div className="tw:flex tw:flex-wrap tw:items-baseline tw:justify-between tw:gap-2 tw:mb-4">
        <h2 className="ui-title-5 tw:font-bold tw:mb-0"><BedDouble aria-hidden="true" />Rooms</h2>
        {!state.loading && !state.error && state.rooms.length > 0 && (
          <span className="ui-small tw:text-muted">
            {state.rooms.filter((room) => freeSlotsOf(room) > 0).length} of {state.rooms.length} with a free bed
          </span>
        )}
      </div>
      {state.loading ? (
        <div className="ui-skeleton-group" aria-busy="true">
          <span className="ui-skeleton tw:w-full tw:rounded-lg" style={{ height: '6rem' }} />
        </div>
      ) : state.error ? (
        <p className="ui-small tw:text-muted tw:mb-0">{state.error} <button type="button" className="ui-button ui-button-link ui-button-small" onClick={state.retry}>Try again</button></p>
      ) : state.rooms.length === 0 ? (
        <p className="ui-small tw:text-muted tw:mb-0">The landlord hasn’t listed any rooms yet.</p>
      ) : (
        <>
          <RoomDirectory rooms={state.rooms} listingPath={listingPath} />
          {canRequest && <SectionLink section="reservation" className="ui-button ui-button-small ui-button-secondary tw:mt-4">Reservation options</SectionLink>}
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
    SHARED_ROOM_TYPES.includes(listing.roomType) && 'How many boarders share each room right now?',
    listing.availableRooms === 0 ? 'When is the next room or slot expected to open?' : 'Can I visit and see the room before reserving?',
  ].filter(Boolean)
}

function WorthAsking({ listing, onAsk }) {
  return (
    <section className="room-details-section">
      <h2 className="tw:flex tw:items-center tw:gap-2 ui-title-5 tw:font-semibold tw:mb-1">
        <CircleHelp size={18} className="tw:text-action" aria-hidden="true" />
        Worth asking the landlord
      </h2>
      <p className="ui-small tw:text-muted tw:mb-4">Choose a question to start a draft. You can edit it before sending.</p>
      <div className="tw:flex tw:flex-col tw:gap-2">
        {questionsFor(listing).map((question) => (
          <button key={question} type="button" className="ui-button ui-button-secondary tw:text-start tw:justify-start tw:font-normal" onClick={() => onAsk(question)}>
            <MessageCircle size={16} className="tw:text-action tw:shrink-0" aria-hidden="true" />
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
  const { myReservations, publicListings, listingsReady, listingsError, reloadListings, recordView, ownerOf, startConversation } = useData()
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
          <Link to={{ pathname: paths.browse, search: state?.browseSearch }} state={{ restoreScrollKey: state?.browseKey }} className="ui-button ui-button-primary">
            Browse rooms
          </Link>
        }
      />
    )
  }

  const owner = ownerOf(listing)
  const freeBeds = rooms.loading || rooms.error ? listing.availableSlots : rooms.rooms.reduce((total, room) => total + freeSlotsOf(room), 0)
  const active = activeReservationFor(myReservations, listing.id)
  const startingRoom = lowestAvailableRoom(rooms.loading || rooms.error ? listing.roomOptions ?? [] : rooms.rooms)
  const minimumStay = listing.minimumStayMonths
  const facts = [
    { icon: Wallet, label: 'Rent from', value: startingRoom ? formatPeso(startingRoom.rent) : freeBeds ? 'Check rooms' : 'No openings' },
    { icon: DoorOpen, label: 'Rooms', value: rooms.loading || rooms.error ? listing.totalRooms : rooms.rooms.length },
    { icon: BedSingle, label: 'Open beds', value: freeBeds },
    { icon: CalendarRange, label: 'Min. stay', value: minimumStay ? `${minimumStay} ${minimumStay === 1 ? 'month' : 'months'}` : 'No minimum' },
  ]

  async function messageLandlord(draft) {
    if (!requireBoarder('message the landlord')) return
    const result = await startConversation({ listing, boarderId: user.id, boarderName: user.name, landlordName: owner.name })
    if (!result.ok) return toast(result.error, 'error')
    navigate(`/boarder/messages/${result.id}`, { state: draft ? { draft } : undefined })
  }

  if (roomId) {
    if (rooms.loading) return <PageSkeleton />
    if (rooms.error) return <EmptyState icon={SearchX} title="Room details couldn’t be loaded" body={rooms.error} action={<button className="ui-button ui-button-primary" onClick={rooms.retry}>Try again</button>} />
    const room = rooms.rooms.find((item) => String(item.id) === roomId)
    if (!room) return <StatusPage status={404} embedded heading="Room unavailable" message="Check the other rooms at this boarding house." action={<Link className="ui-button ui-button-primary" to={`${paths.room(listing.id)}#rooms`}>View rooms</Link>} />
    return <RoomProfile listing={listing} room={room} onAsk={messageLandlord}>
      <BookingCard key={room.id} listing={listing} rooms={{ ...rooms, rooms: [room] }} fixedRoom={room} freeBeds={freeSlotsOf(room)}
        owner={owner} onMessage={active ? messageLandlord : (draft) => messageLandlord(draft ?? `Hi, I’d like to ask about ${room.name} at ${listing.name}.`)}
        headingRef={bookingHeading} active={active} requestedRoomId={roomId} />
    </RoomProfile>
  }

  return (
    <div ref={rootRef} className="room-details">
      <ListingHeader listing={listing} freeBeds={freeBeds} />
      <PhotoGallery key={listing.id} listing={listing} layout="wide" sampleType={paths.isPublic ? null : listing.roomType} />

      <SectionNav sections={DETAIL_SECTIONS} current={currentSection} />
      <div className="room-details-grid">
        <div className="room-details-overview" id="overview">
          <ListingFacts facts={facts} />
          <section className="room-details-section">
            <h2 className="ui-title-5 tw:font-bold tw:mb-2"><House aria-hidden="true" />About this place</h2>
            <p className="ui-small tw:mb-4">{listing.description || 'No description yet.'}</p>
            {listing.amenities.length > 0 && <FeatureList features={listing.amenities} className="ui-small" iconSize={16} />}
            <div className="tw:mt-6">
              <h3 className="ui-title-6 tw:font-semibold tw:mb-2">Utilities and bills</h3>
              <IncludedUtilities listing={listing} tiles />
            </div>
          </section>
        </div>

        <BookingCard
          key={JSON.stringify([listing.id, requestedRoomId])}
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
          <LivingHere listing={listing} title="Stay terms and house rules" id="stay-terms" showUtilities={false} plain />
          <LocationCard listing={listing} />
          <ReviewsSection listing={listing} />
          <WorthAsking listing={listing} onAsk={messageLandlord} />
        </div>
      </div>
    </div>
  )
}
