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
import { ListingsError, ListingsLoading } from '../components/listings/ListingsStatus'
import { BannerPhoto, photo } from '../components/site/SiteParts'
import FeaturedRooms, { ReviewSpotlight } from '../components/site/FeaturedRooms'
import HeroSearch from '../components/site/HeroSearch'
import '@fontsource/dm-serif-display/latin-400-italic.css'
import '../styles/home.css'

function Hero() {
  const banner = useBannerParallax()
  return (
    <header ref={banner} className="site-banner home-hero">
      <BannerPhoto image={photo('pages/home-day-night')} dayNight />
      <div className="container body">
        <h1>Find your room in<br /><em>Baybay City</em></h1>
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
    <section id="room-types" className="home-block container">
      <div className="home-heading">
        <h2>Browse by room type</h2>
        <Link viewTransition to="/rooms#room-results">All rooms <ArrowRight size={18} /></Link>
      </div>
      <div className="home-types">
        {types.map(({ name, rent }) => (
          <Link viewTransition className="home-type" key={name}
            to={`/rooms?roomType=${encodeURIComponent(name)}&available=1&sort=price-asc#room-results`}>
            <img src={photo(typeImages[name])} alt="" />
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
    <section id="areas" className="home-block container home-areas">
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
      <Link viewTransition className="home-map" to="/rooms?view=map&available=1#room-results">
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
    <section className="home-block container">
      <div className="home-guide">
        <div>
          <ShieldCheck size={30} aria-hidden="true" />
          <h2>Before you move in</h2>
          <p>Compare up to three houses side by side. Check what rent covers and ask the landlord about deposits and house rules before sending a request.</p>
          <p>It’s free to send a request. Your stay is confirmed once the landlord approves it.</p>
          <Link viewTransition to="/services">How RoomEase works <ArrowRight size={17} /></Link>
        </div>
        {highlights.length > 0 ? <ReviewSpotlight reviews={highlights} /> :
          <img alt="" loading="lazy" src={photo('pages/about-story-1')} />}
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
        <div className="home-block container"><ListingsError error={listingsError} onRetry={reloadListings} /></div>
      ) : !listingsReady ? (
        <div className="home-block container"><ListingsLoading className="col-md-4" /></div>
      ) : open.length ? (
        <>
          <RoomTypes types={types} />
          <FeaturedRooms listings={open} ratingOf={ratingOf} />
          {open.length > 1 && <Areas areas={areas} />}
        </>
      ) : (
        <div className="home-block container home-empty" role="status">
          <Search size={28} aria-hidden="true" />
          <h2>{publicListings.length ? 'No open beds right now' : 'No boarding houses listed yet'}</h2>
          {publicListings.length ? <Link to="/rooms#room-results">See all boarding houses <ArrowRight size={18} /></Link> :
            <p>Check back for new listings in Baybay City.</p>}
        </div>
      )}
      <Guide listings={listingsError ? [] : publicListings} />
      {!user && (
        <div className="home-owner container">
          <span>Have a room to rent?</span>
          <Link viewTransition to="/signup" state={{ role: 'landlord' }}>List your property <ArrowUpRight size={18} /></Link>
        </div>
      )}
    </>
  )
}
