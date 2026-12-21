import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, ChevronRight, Map, MapPin, Search, ShieldCheck } from 'lucide-react'
import { useBannerParallax } from '../hooks/useMotion'
import { fetchReviewHighlights } from '../api/reviews'
import { USE_API } from '../config/api'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { formatPeso } from '../data/mockData'
import { homeInventory } from '../data/homeInventory'
import { freeSlotsOf } from '../data/rooms'
import { ListingsError, ListingsLoading } from '../components/listings/ListingsStatus'
import { BannerPhoto, photo } from '../components/site/SiteParts'
import FeaturedRooms, { ReviewSpotlight } from '../components/site/FeaturedRooms'
import HeroSearch from '../components/site/HeroSearch'
import { CountUp } from '../components/ui/CountUp'
import '../styles/home.css'

function Hero() {
  const banner = useBannerParallax()
  return (
    <header ref={banner} className="site-banner home-hero">
      <BannerPhoto image={photo('pages/home-day-night')} dayNight />
      <div className="ui-wrap body">
        <h1>
          <span className="line-mask"><span className="line-rise">Find your room in</span></span>
          <span className="line-mask"><span className="line-rise" style={{ '--line-i': 1 }}><em>Baybay City</em></span></span>
        </h1>
        <p className="lede">Compare rent, room types and open beds in boarding houses near VSU and around town.</p>
        <HeroSearch />
        <nav className="home-shortcuts" aria-label="Quick searches">
          <span>Quick searches</span>
          <Link viewTransition to="/rooms?sort=nearest&from=vsu&available=1#room-results">Closest to VSU</Link>
          <Link viewTransition to="/rooms?max=3000&available=1#room-results">Up to ₱3,000</Link>
          <Link viewTransition to="/rooms?view=map#room-results"><Map size={16} /> Map view</Link>
        </nav>
      </div>
    </header>
  )
}

function HomePulse({ open, types, areas }) {
  const openBeds = open.reduce((total, house) => {
    const counted = house.roomCounts?.freeSlots
    if (typeof counted === 'number') return total + counted
    const rooms = house.roomOptions ?? house.rooms ?? []
    return total + rooms.reduce((sum, room) => sum + (room.freeSlots ?? freeSlotsOf(room)), 0)
  }, 0)
  const rents = types.map(({ rent }) => rent).filter((rent) => rent > 0)
  const lowestRent = rents.length ? Math.min(...rents) : 0

  return (
    <section className="ui-wrap home-pulse-wrap" aria-label="Live directory summary">
      <dl className="home-pulse reveal-stagger">
        <div>
          <dt>Open houses</dt>
          <dd className="stat-num"><CountUp value={open.length} duration={850} /></dd>
        </div>
        <div>
          <dt>Beds available</dt>
          <dd className="stat-num"><CountUp value={openBeds} duration={950} /></dd>
        </div>
        <div>
          <dt>Areas covered</dt>
          <dd className="stat-num"><CountUp value={Math.max(1, areas.length)} duration={850} /></dd>
        </div>
        {lowestRent > 0 && (
          <div>
            <dt>Starting monthly rent</dt>
            <dd className="stat-num"><CountUp value={lowestRent} format={formatPeso} duration={1050} /></dd>
          </div>
        )}
      </dl>
    </section>
  )
}

// Category illustrations are never used as property photos.
const typeImages = {
  'Single Room': 'home/single-room',
  'Private Room': 'home/private-room',
  'Double Sharing': 'home/double-sharing',
  'Bed Spacer': 'home/bed-spacer',
  Dormitory: 'room-types/dormitory',
}

function RoomTypes({ types }) {
  if (types.length < 2) return null
  return (
    <section id="room-types" className="home-block ui-wrap">
      <div className="home-heading reveal">
        <h2>Browse by room type</h2>
        <Link viewTransition to="/rooms#room-results">All rooms <ArrowRight size={18} /></Link>
      </div>
      <div className="home-types reveal-stagger">
        {types.map(({ name, rent }) => (
          <Link viewTransition className="home-type" key={name}
            to={`/rooms?roomType=${encodeURIComponent(name)}&available=1&sort=price-asc#room-results`}>
            <img src={photo(typeImages[name])} alt="" />
            <span className="home-type-arrow" aria-hidden="true"><ArrowUpRight size={16} /></span>
            <strong>{name}</strong>
            <span>{rent > 0 ? `From ${formatPeso(rent)} / month` : 'See available rooms'}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}

function Areas({ areas }) {
  if (!areas.length) return null
  const path = (area) => `/rooms?location=${encodeURIComponent(area)}&available=1&sort=price-asc#room-results`
  return (
    <section id="areas" className="home-block ui-wrap home-areas reveal-stagger">
      <div>
        <h2>Explore by area</h2>
        <p>Starting rents for rooms with open beds in Baybay City.</p>
        {areas.map(({ name, count, rent }) => (
          <Link viewTransition className="home-area" key={name} to={path(name)}>
            <MapPin size={19} aria-hidden="true" />
            <span><strong>{name}</strong><small>{count} {count === 1 ? 'house' : 'houses'}</small></span>
            {rent > 0 && <span>From {formatPeso(rent)}/mo</span>}
            <ChevronRight size={18} aria-hidden="true" />
          </Link>
        ))}
      </div>
      <Link viewTransition className="home-map reveal-photo" to="/rooms?view=map&available=1#room-results">
        <img src={photo('home/baybay')} alt="" loading="lazy" />
        <span><Map size={17} /> See houses on map</span>
      </Link>
    </section>
  )
}

function Guide({ listings }) {
  const { reviews } = useData()
  const [quotes, setQuotes] = useState([])
  useEffect(() => {
    if (!USE_API) return
    let current = true
    fetchReviewHighlights().then((result) => {
      if (current && result.ok) setQuotes(result.reviews)
    })
    return () => { current = false }
  }, [])
  const highlights = (USE_API ? quotes : reviews)
    .map((review) => ({ review, listing: listings.find((house) => house.id === review.listingId) }))
    .filter(({ listing, review }) => listing && review.comment?.trim())
    .slice(0, 3)
  return (
    <section className="home-block ui-wrap">
      <div className="home-guide reveal">
        <div>
          <ShieldCheck size={30} aria-hidden="true" />
          <h2>Before you move in</h2>
          <p>Compare up to three houses side by side. Check what rent covers and ask the landlord about deposits and house rules before sending a request.</p>
          <p>It’s free to send a request. Your stay is confirmed once the landlord approves it.</p>
          <Link viewTransition to="/services">How RoomEase works <ArrowRight size={17} /></Link>
        </div>
        {highlights.length > 0 ? <ReviewSpotlight reviews={highlights} /> :
          <img className="reveal-photo" alt="" loading="lazy" src={photo('pages/about-story-1')} />}
      </div>
    </section>
  )
}

export default function Landing() {
  const { publicListings, listingsReady, listingsError, reloadListings, ratingOf } = useData()
  const { user } = useAuth()
  const { open, types, areas } = homeInventory(publicListings, ratingOf)
  return (
    <>
      <Hero />
      {listingsError ? (
        <div className="home-block ui-wrap"><ListingsError error={listingsError} onRetry={reloadListings} /></div>
      ) : !listingsReady ? (
        <div className="home-block ui-wrap"><ListingsLoading className="tw:md:w-1/3" /></div>
      ) : open.length ? (
        <>
          <HomePulse open={open} types={types} areas={areas} />
          <RoomTypes types={types} />
          <FeaturedRooms listings={open} ratingOf={ratingOf} />
          {open.length > 1 && <Areas areas={areas} />}
        </>
      ) : (
        <div className="home-block ui-wrap home-empty" role="status">
          <Search size={28} aria-hidden="true" />
          <h2>{publicListings.length ? 'No open beds right now' : 'No boarding houses listed yet'}</h2>
          {publicListings.length ? <Link to="/rooms#room-results">See all boarding houses <ArrowRight size={18} /></Link> :
            <p>Check back for new listings in Baybay City.</p>}
        </div>
      )}
      <Guide listings={listingsError ? [] : publicListings} />
      {!user && (
        <div className="home-owner ui-wrap reveal">
          <span>Have a room to rent?</span>
          <Link viewTransition to="/signup" state={{ role: 'landlord' }}>List your property <ArrowUpRight size={18} /></Link>
        </div>
      )}
    </>
  )
}
