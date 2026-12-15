import OverviewFilters from '../../components/dashboard/OverviewFilters'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarCheck, CalendarDays, CloudOff, Heart, House, MapPin, MessageCircle, Search } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { AREAS, formatDate, LOCATIONS, ROOM_TYPES } from '../../data/mockData'
import { boarderSteps, recommendRooms, whenText } from '../../data/insights'
import { formatMoveInAmount } from '../../data/moveInCosts'
import { listingRoomPath, matchListingRooms } from '../../data/rooms'
import RoomPreview from '../../components/listings/RoomPreview'
import { isCurrentStay, reservationLink } from '../../data/reservations'
import { Greeting, Metric } from '../../components/dashboard/Overview'
import { NextSteps } from '../../components/dashboard/NextSteps'
import StreetArt from '../../components/illustrations/StreetArt'
import { ListingsError, ListingsLoading } from '../../components/listings/ListingsStatus'
import { FavoriteButton } from '../../components/listings/RoomCard'
import { CompareButton } from '../../components/listings/CompareControls'
import { RentBox, SelectBox } from '../../components/listings/FilterFields'
import { EmptyState, SectionHeader } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'
import StayOverview, { MoveInCosts } from './StayOverview'
import useArrival from './useArrival'
import './boarder-overview.css'

const DEFAULT_FILTERS = { location: '', min: '1000', max: '10000', roomType: '' }

// Turns the dashboard search into Browse Rooms query parameters.
function SearchPanel() {
  const navigate = useNavigate()
  const [form, setForm] = useState(DEFAULT_FILTERS)
  const [error, setError] = useState('')
  function update(key) {
    return (value) => {
      setForm((current) => ({ ...current, [key]: value }))
      if (key === 'min' || key === 'max') setError('')
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (form.min && form.max && Number(form.min) > Number(form.max)) {
      setError('Minimum rent can’t be higher than maximum rent.')
      event.currentTarget.querySelector('input')?.focus()
      return
    }
    const params = new URLSearchParams(Object.entries(form).filter(([, value]) => value))
    navigate(`/boarder/browse?${params}`)
  }

  return (
    <section className="overview-panel">
      <div>
        <div className="tw:flex tw:items-center tw:gap-4">
          <span className="icon-circle tw:bg-accent tw:text-white">
            <Search size={20} aria-hidden="true" />
          </span>
          <div>
            <h2 className="overview-title">Find a boarding house</h2>
            <p className="ui-small tw:text-muted tw:mb-0">Search by location, budget, or room type.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="tw:mt-6">
          <div className="ui-grid tw:gutter-4">
            <div className="tw:sm:w-1/2 tw:lg:w-1/3">
              <SelectBox label="Location" icon={MapPin} value={form.location} onChange={update('location')}>
                <option value="">Baybay City</option>
                {AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </SelectBox>
            </div>
            <div className="tw:sm:w-1/2 tw:lg:flex-1">
              <RentBox label="Min Rent" value={form.min} onChange={update('min')} />
            </div>
            <div className="tw:sm:w-1/2 tw:lg:flex-1">
              <RentBox label="Max Rent" value={form.max} onChange={update('max')} />
            </div>
            <div className="tw:sm:w-1/2 tw:lg:flex-1">
              <SelectBox label="Room Type" value={form.roomType} onChange={update('roomType')}>
                <option value="">Any Type</option>
                {ROOM_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </SelectBox>
            </div>
          </div>
          {error && (
            <p role="alert" className="ui-small tw:text-danger tw:mt-4 tw:mb-0">
              {error}
            </p>
          )}
          <button type="submit" className="ui-button ui-button-primary tw:w-full tw:mt-4" style={{ height: '2.75rem' }}>
            <Search size={16} aria-hidden="true" />
            Search
          </button>
        </form>
      </div>
    </section>
  )
}

function Recommendation({ listing, reasons }) {
  const { favorites, toggleFavorite } = useData()
  const room = listing.searchRoom
  const type = room?.type ?? listing.roomType
  const rent = room?.rent ?? listing.price
  return (
    <article>
      <Link to={listingRoomPath(`/boarder/rooms/${listing.id}`, room)}>
        <div className="stay-thumb">
          <RoomPreview listing={listing} />
        </div>
        <h3 title={listing.name}>{listing.name}</h3>
        <p>{listing.area} · {listing.availableRooms ? type : 'Full'}</p>
        <p><b>{rent ? formatMoveInAmount(rent) : 'Ask landlord'}</b>{rent > 0 && ' / month'}</p>
      </Link>
      <FavoriteButton listing={listing} isFavorite={favorites.includes(listing.id)} onToggle={toggleFavorite} />
      <CompareButton listing={listing} />
      {reasons?.length > 0 && (
        <details>
          <summary>Why this pick?</summary>
          {reasons.map((reason) => <p key={reason.key}>{reason.text}</p>)}
        </details>
      )}
    </article>
  )
}

function Explore() {
  const { publicListings, listingsReady, listingsError, reloadListings, favorites, favoritesReady, favoritesError, reloadFavorites, myReservations, recentlyViewed, ratingOf } = useData()
  const [filter, setFilter] = useState('All')
  const saved = filter === 'Saved'
  const budget = filter === 'Under ₱3,500'
  const items = saved
    ? publicListings.filter((listing) => favorites.includes(listing.id)).map((listing) => ({ listing: matchListingRooms(listing, {}) }))
    : recommendRooms({
      listings: publicListings, favorites, reservations: myReservations, recentlyViewed, ratingOf,
      count: budget ? publicListings.length : 4,
    }).items.filter(({ listing }) => !budget || (listing.searchRoom.rent > 0 && listing.searchRoom.rent < 3500))
  const more = saved ? '/boarder/favorites' : budget ? '/boarder/browse?max=3499&available=1' : '/boarder/browse'

  return (
    <section id="discover" tabIndex={-1}>
      <div className="stay-row stay-filters">
        <h2 className="overview-title">Explore rooms</h2>
        <OverviewFilters label="Filter rooms" value={filter}>
          {['All', 'Saved', 'Under ₱3,500'].map((option) => (
            <button key={option} type="button" aria-pressed={filter === option} onClick={() => setFilter(option)}>{option}</button>
          ))}
        </OverviewFilters>
      </div>
      {!listingsReady || (saved && !favoritesReady) ? <ListingsLoading count={4} className="tw:w-1/2 tw:lg:w-1/4" /> :
        listingsError ? <ListingsError error={listingsError} onRetry={reloadListings} /> :
        saved && favoritesError ? (
          <EmptyState icon={CloudOff} title="Saved rooms couldn’t be loaded" body={favoritesError}
            action={<button type="button" className="ui-button ui-button-primary" onClick={reloadFavorites}>Try again</button>} />
        ) : items.length ? (
          <div key={filter} className="stay-picks">
            {items.slice(0, 4).map(({ listing, reasons }) => (
              <Recommendation key={listing.id} listing={listing} reasons={reasons} />
            ))}
          </div>
        ) : (
          <p>{saved ? 'Use the heart on a room to save it here.' : 'No matching recommendations right now.'}</p>
        )}
      <Link to={more} className="arrow-link">{saved ? 'View favorites' : 'Browse rooms'}</Link>
    </section>
  )
}

function BoarderMetrics({ request, room }) {
  const { favorites, favoritesReady, favoritesError, myReservations, counts, publicListings, listingsReady, listingsError, conversationsReady, conversationsError } = useData()
  const rent = request?.hasSnapshot ? request.rent : room?.rent ?? request?.rent
  const open = publicListings.filter((listing) => listing.availableRooms > 0).length
  const available = listingsReady && !listingsError
  const pending = myReservations.filter((item) => item.status === 'Pending').length
  const active = myReservations.filter((item) => isCurrentStay(item)).length
  const dateLabel = request?.status === 'Approved' ? 'Planned' : 'Requested'
  return (
    <div className="overview-metrics">
      <Metric label="Saved rooms" value={available && favoritesReady && !favoritesError ? favorites.length : '–'} hint="On your shortlist" icon={Heart} to="/boarder/favorites" />
      <Metric label="Reservations" value={myReservations.length} hint={pending ? `${pending} pending` : active ? `${active} active` : 'No pending requests'} icon={CalendarCheck} to="/boarder/reservations" />
      {request ? (
        <>
          <Metric label="Monthly rent" value={rent != null ? formatMoveInAmount(rent) : '–'}
            hint={rent == null ? 'Ask landlord' : request.hasSnapshot ? 'At request' : 'Listed rate'} icon={House} to={reservationLink(request.id)} />
          <Metric label="Move-in" value={request.moveIn ? formatDate(request.moveIn).split(',')[0] : '–'}
            hint={request.stayStatus === 'moved_in' ? 'Moved in' : request.moveIn ? `${dateLabel} · ${whenText(request.moveIn)}` : 'To be arranged'}
            icon={CalendarDays} to={reservationLink(request.id)} />
        </>
      ) : (
        <>
          <Metric label="Open houses" value={available ? open : '–'} hint="With beds available" icon={House} to="/boarder/browse?available=1" />
          <Metric label="Messages" value={conversationsReady && !conversationsError ? counts.messages : '–'} hint="Unread messages" icon={MessageCircle} to="/boarder/messages" />
        </>
      )}
    </div>
  )
}

function greeting(request, listing) {
  if (!request) return 'Explore rooms near VSU and save the ones you like.'
  const name = listing?.name ?? request.listingName ?? 'your boarding house'
  if (request.status === 'Pending') return `Your request at ${name} is waiting for a reply.`
  if (request.stayStatus === 'moved_in') return `You’re staying at ${name}.`
  return `Your room at ${name} is approved. Contact the landlord to confirm your arrival.`
}

export default function BoarderDashboard() {
  const { publicListings, myReservations, myReservationsReady, myReservationsError, reloadMyReservations, conversations, listingById, ownerOf } = useData()
  const arrival = useArrival()
  const { request } = arrival
  if (!myReservationsReady) return <PageSkeleton />
  if (myReservationsError) {
    return <EmptyState icon={CloudOff} title="Your reservations couldn’t be loaded" body={myReservationsError}
      action={<button className="ui-button ui-button-primary" onClick={reloadMyReservations}>Try again</button>} />
  }

  const listing = publicListings.find((item) => item.id === request?.listingId)
  const room = (listing?.rooms ?? listing?.roomOptions)?.find((item) => item.id === request?.roomId)
  const steps = boarderSteps({
    reservations: myReservations,
    conversations, listings: publicListings, listingById, ownerOf,
  })

  return (
    <div className="overview boarder-overview">
      <Greeting subtitle={greeting(request, listing)} section="Discover" />
      <BoarderMetrics request={request} room={room} />
      <StayOverview arrival={arrival} listing={listing} room={room} />
      <Explore />

      <div className={request ? 'overview-split stay-bottom' : ''}>
        <section className="overview-panel stay-updates" id="updates" tabIndex={-1}>
          <div className="stay-row tw:mb-4">
            <h2 className="overview-title">Recent updates</h2>
            <Link className="arrow-link" to="/boarder/reservations">All requests</Link>
          </div>
          {steps.length ? <NextSteps steps={steps} /> : (
            <p className="ui-small tw:text-muted tw:mb-0">No updates yet. Your requests and replies will appear here.</p>
          )}
        </section>
        {request && <MoveInCosts request={request} room={room} listing={listing} />}
      </div>
      <SearchPanel />

      <section>
        <SectionHeader title="Popular locations" actionTo="/boarder/browse" />
        <div className="ui-grid tw:gutter-4">
          {LOCATIONS.map((location) => {
            const count = publicListings.filter((listing) => listing.area === location.name).length
            return (
              <div key={location.id} className="tw:w-1/2 tw:md:w-1/4">
                <Link to={`/boarder/browse?location=${encodeURIComponent(location.name)}`} className="ui-panel tw:h-full tw:p-2 text-reset-link hover-zoom">
                  <div className="ui-media tw:rounded-xl tw:overflow-hidden">
                    <StreetArt variant={location.art} />
                  </div>
                  <div className="tw:flex tw:flex-wrap tw:wrap-anywhere tw:items-start tw:gap-2 tw:px-1 tw:pt-4 tw:pb-1">
                    <MapPin size={16} className="tw:shrink-0 tw:mt-1 tw:text-ink" aria-hidden="true" />
                    <div>
                      <p className="ui-small tw:font-semibold tw:text-ink tw:mb-0">{location.name}</p>
                      <p className="text-xs tw:text-muted tw:mb-0">
                        {count} {count === 1 ? 'listing' : 'listings'}
                      </p>
                    </div>
                  </div>
                </Link>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
