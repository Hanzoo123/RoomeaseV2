import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MapPin, Search } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { AREAS, formatPeso, LOCATIONS, ROOM_TYPES } from '../../data/mockData'
import { boarderSteps, recommendRooms } from '../../data/insights'
import { NextSteps } from '../../components/dashboard/NextSteps'
import RoomArt from '../../components/illustrations/RoomArt'
import StreetArt from '../../components/illustrations/StreetArt'
import { ListingsLoading } from '../../components/listings/ListingsStatus'
import RoomCard from '../../components/listings/RoomCard'
import { RentBox, SelectBox } from '../../components/listings/FilterFields'
import { photo } from '../../components/site/SiteParts'
import { SectionHeader, WelcomeBanner } from '../../components/ui'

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
    <section className="card">
      <div className="card-body p-4">
        <div className="d-flex align-items-center gap-3">
          <span className="icon-circle bg-primary text-white">
            <Search size={20} aria-hidden="true" />
          </span>
          <div>
            <h2 className="h5 fw-semibold tracking-tight mb-0">Find a boarding house</h2>
            <p className="small text-body-secondary mb-0">Search by location, budget, or room type.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4">
          <div className="row g-3">
            <div className="col-sm-6 col-lg-4">
              <SelectBox label="Location" showLabel={false} icon={MapPin} value={form.location} onChange={update('location')}>
                <option value="">Baybay City</option>
                {AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </SelectBox>
            </div>
            <div className="col-sm-6 col-lg">
              <RentBox label="Min Rent" value={form.min} onChange={update('min')} />
            </div>
            <div className="col-sm-6 col-lg">
              <RentBox label="Max Rent" value={form.max} onChange={update('max')} />
            </div>
            <div className="col-sm-6 col-lg">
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
            <p role="alert" className="small text-danger mt-3 mb-0">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-primary w-100 mt-3" style={{ height: '2.75rem' }}>
            <Search size={16} aria-hidden="true" />
            Search
          </button>
        </form>
      </div>
    </section>
  )
}

// One sentence for the banner, from what is actually going on with the boarder's requests.
function bannerLine(steps, hasRequests) {
  if (steps.some((step) => step.tone === 'good')) return 'A landlord said yes. Your next steps are just below.'
  if (steps.length) return `${steps.length} ${steps.length === 1 ? 'thing' : 'things'} to look at on your requests and messages.`
  return hasRequests ? 'Nothing is waiting on you right now.' : 'Start with the rooms closest to VSU.'
}

export default function BoarderDashboard() {
  const { user } = useAuth()
  const { publicListings, listingsReady, favorites, toggleFavorite, myReservations, recentlyViewed, conversations, listingById, ownerOf, ratingOf } = useData()

  const steps = boarderSteps({ reservations: myReservations, conversations, listings: publicListings, listingById, ownerOf })
  const picks = recommendRooms({ listings: publicListings, favorites, reservations: myReservations, recentlyViewed, ratingOf })

  return (
    <div className="d-flex flex-column gap-4">
      <WelcomeBanner title={`Welcome back, ${user.firstName}!`} subtitle={bannerLine(steps, myReservations.length > 0)} art={<RoomArt variant="single" />} image={photo('pages/about-cta')} />

      <section>
        <SectionHeader title="Your move" subtitle="Replies, messages and requests that still need something from you." actionLabel="All requests" actionTo="/boarder/reservations" />
        <NextSteps steps={steps} hasRequests={myReservations.length > 0} />
      </section>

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
            <div className="row g-4">
              {picks.items.map(({ listing, reasons }) => (
                <div key={listing.id} className="col-sm-6 col-xl-4">
                  <RoomCard listing={listing} reasons={reasons} isFavorite={favorites.includes(listing.id)} onToggleFavorite={toggleFavorite} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-body-secondary">No rooms with a free slot right now. <Link to="/boarder/browse">See every listing</Link> or check back soon.</p>
          )
        ) : (
          <ListingsLoading />
        )}
      </section>

      <SearchPanel />

      <section>
        <SectionHeader title="Popular Locations" actionTo="/boarder/browse" />
        <div className="row g-3">
          {LOCATIONS.map((location) => {
            const count = publicListings.filter((listing) => listing.area === location.name).length
            return (
              <div key={location.id} className="col-6 col-md-3">
                <Link to={`/boarder/browse?location=${encodeURIComponent(location.name)}`} className="card h-100 p-2 text-reset-link hover-zoom">
                  <div className="ratio rounded-3 overflow-hidden" style={{ '--bs-aspect-ratio': '62.5%' }}>
                    <StreetArt variant={location.art} />
                  </div>
                  <div className="d-flex align-items-start gap-2 px-1 pt-3 pb-1">
                    <MapPin size={16} className="flex-shrink-0 mt-1 text-body" aria-hidden="true" />
                    <div>
                      <p className="small fw-semibold text-body mb-0">{location.name}</p>
                      <p className="text-xs text-body-secondary mb-0">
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
