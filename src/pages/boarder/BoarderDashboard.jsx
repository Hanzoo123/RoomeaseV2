import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CloudOff, MapPin, Search } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { AREAS, formatPeso, LOCATIONS, ROOM_TYPES } from '../../data/mockData'
import { boarderSteps, recommendRooms } from '../../data/insights'
import { NextSteps } from '../../components/dashboard/NextSteps'
import StreetArt from '../../components/illustrations/StreetArt'
import { ListingsLoading } from '../../components/listings/ListingsStatus'
import RoomCard from '../../components/listings/RoomCard'
import { RentBox, SelectBox } from '../../components/listings/FilterFields'
import { PageSkeleton } from '../../components/ui/feedback'
import { EmptyState, SectionHeader, WelcomeBanner } from '../../components/ui'

const DEFAULT_FILTERS = { location: '', min: '1000', max: '10000', roomType: '' }

// Turns the dashboard search into Browse Rooms query parameters.
function SearchPanel() {
  const navigate = useNavigate()
  const [form, setForm] = useState(DEFAULT_FILTERS)
  const [error, setError] = useState('')
  const update = (key) => (value) => setForm((current) => ({ ...current, [key]: value }))

  function handleSubmit(event) {
    event.preventDefault()
    if (form.min && form.max && Number(form.min) > Number(form.max)) {
      setError('Min rent can’t be higher than max rent.')
      return
    }
    const params = new URLSearchParams(Object.entries(form).filter(([, value]) => value))
    navigate(`/boarder/browse?${params}`)
  }

  return (
    <section className="ui-panel">
      <div className="ui-panel-body tw:p-6">
        <div className="tw:flex tw:items-center tw:gap-4">
          <span className="icon-circle tw:bg-accent tw:text-white">
            <Search size={20} aria-hidden="true" />
          </span>
          <div>
            <h2 className="ui-title-5 tw:font-semibold tracking-tight tw:mb-0">Find a boarding house</h2>
            <p className="ui-small tw:text-muted tw:mb-0">Search by location, budget, or room type.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="tw:mt-6">
          <div className="ui-grid tw:gutter-4">
            <div className="tw:sm:w-1/2 tw:lg:w-1/3">
              <SelectBox label="Location" showLabel={false} icon={MapPin} value={form.location} onChange={update('location')}>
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

export default function BoarderDashboard() {
  const { user } = useAuth()
  const {
    publicListings, listingsReady, favorites, toggleFavorite, recentlyViewed, conversations, listingById, ratingOf,
    myReservations, myReservationsReady, myReservationsError, reloadMyReservations,
  } = useData()

  if (!myReservationsReady) return <PageSkeleton />
  const [next, ...updates] = boarderSteps({ reservations: myReservations, conversations, listings: publicListings, listingById })
  const picks = recommendRooms({ listings: publicListings, favorites, reservations: myReservations, recentlyViewed, ratingOf })

  return (
    <div className="tw:flex tw:flex-col tw:gap-6">
      {myReservationsError ? (
        <EmptyState icon={CloudOff} title="Requests couldn’t be loaded" body={myReservationsError}
          action={<button className="ui-button ui-button-primary" onClick={reloadMyReservations}>Try again</button>} />
      ) : next ? (
        <WelcomeBanner
          label={next.label}
          tone={next.tone}
          title={next.title}
          subtitle={next.detail}
          actionLabel={next.actions[0].label}
          actionTo={next.actions[0].to}
        />
      ) : (
        <WelcomeBanner
          title={`Welcome back, ${user.firstName}!`}
          subtitle={myReservations.length ? 'You have no active stays or requests.' : 'Compare rooms near VSU and send a request when you’re ready.'}
          actionLabel="Browse rooms"
          actionTo="/boarder/browse"
        />
      )}

      {!myReservationsError && updates.length > 0 && (
        <section>
          <SectionHeader title="More updates" actionLabel="All requests" actionTo="/boarder/reservations" />
          <NextSteps steps={updates} />
        </section>
      )}

      <SearchPanel />

      <section>
        <SectionHeader
          title={picks.basis === 'history' ? 'Picked for you' : 'Closest to VSU'}
          subtitle={
            picks.basis === 'history'
              ? `Based on the ${picks.interestCount} ${picks.interestCount === 1 ? 'room' : 'rooms'} you saved, asked about or looked at (around ${formatPeso(picks.anchor)}).`
              : 'Save or ask about a few rooms and these will start to fit your budget and what you look for.'
          }
          actionTo="/boarder/browse"
        />
        {listingsReady ? (
          picks.items.length > 0 ? (
            <div className="ui-grid tw:gutter-6">
              {picks.items.map(({ listing, reasons }) => (
                <div key={listing.id} className="tw:sm:w-1/2 tw:xl:w-1/3">
                  <RoomCard listing={listing} reasons={reasons} isFavorite={favorites.includes(listing.id)} onToggleFavorite={toggleFavorite} />
                </div>
              ))}
            </div>
          ) : (
            <p className="tw:text-muted">No rooms with a free slot right now. <Link to="/boarder/browse">See every listing</Link> or check back soon.</p>
          )
        ) : (
          <ListingsLoading />
        )}
      </section>

      <section>
        <SectionHeader title="Popular Locations" actionTo="/boarder/browse" />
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
