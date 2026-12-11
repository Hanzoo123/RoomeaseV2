import { useEffect, useState } from 'react'
import { useBannerParallax, useRoomPhotoTransition } from '../hooks/useMotion'
import { Link, useNavigate } from 'react-router-dom'
import { BadgeCheck, CalendarCheck, MapPin, Quote, Search, Star } from 'lucide-react'
import { fetchReviewHighlights } from '../api/reviews'
import { USE_API } from '../config/api'
import { useData } from '../context/DataContext'
import { AREAS, availabilityOf, distanceKm, formatDistance, formatPeso, LOCATIONS, rentLabel, VSU_COORDS } from '../data/mockData'
import StreetArt from '../components/illustrations/StreetArt'
import { ListingsLoading } from '../components/listings/ListingsStatus'
import { ArrowLink, CountUp, Dots, Eyebrow, PillLink, photo } from '../components/site/SiteParts'
import { CtaCard, Gallery, ServiceCards, WhyChoose } from '../components/site/Sections'
import { Stars } from '../components/reviews/Stars'
import { ListingImage } from '../components/ui'

// Where / budget search that sits at the bottom of the banner, like the template's search bar.
function HeroSearch() {
  const navigate = useNavigate()
  const [location, setLocation] = useState('')
  const [budget, setBudget] = useState('')

  return (
    <form
      className="search-pill"
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        const params = new URLSearchParams(Object.entries({ location, max: budget }).filter(([, value]) => value))
        navigate(`/rooms${params.size ? `?${params}` : ''}`, { viewTransition: true })
      }}
    >
      <label className="sp-field">
        <MapPin size={20} aria-hidden="true" />
        <span>
          <span className="sp-label">Where</span>
          <select value={location} onChange={(event) => setLocation(event.target.value)} aria-label="Location">
            <option value="">Anywhere</option>
            {AREAS.map((area) => (
              <option key={area}>{area}</option>
            ))}
          </select>
        </span>
      </label>
      <span className="sp-divider" aria-hidden="true" />
      <label className="sp-field">
        <span className="sp-peso" aria-hidden="true">
          ₱
        </span>
        <span>
          <span className="sp-label">Monthly budget</span>
          <select value={budget} onChange={(event) => setBudget(event.target.value)} aria-label="Monthly budget">
            <option value="">Any budget</option>
            <option value="2000">Up to ₱2,000</option>
            <option value="3000">Up to ₱3,000</option>
            <option value="4000">Up to ₱4,000</option>
          </select>
        </span>
      </label>
      <button type="submit" className="pill pill-primary">
        <Search size={16} aria-hidden="true" />
        Search rooms
      </button>
    </form>
  )
}

function Hero({ stats }) {
  const banner = useBannerParallax()
  return (
    <header ref={banner} className="site-banner home-hero">
      <img src={photo('pages/about-cta')} alt="" fetchPriority="high" decoding="async" />
      <div className="shade" />
      <div className="container body">
        <Eyebrow>Boarding houses in Baybay City, Leyte</Eyebrow>
        <h1>
          Find a <span>boarding house</span> that feels like <span>home.</span>
        </h1>
        <p className="lede">Compare rooms near VSU and the town center, read reviews from real boarders, and reserve online in minutes.</p>
        <div className="d-flex flex-wrap gap-3 mt-4">
          <PillLink to="/rooms" arrow>
            Find a place to stay
          </PillLink>
          <PillLink to="/signup" variant="light">
            Get started
          </PillLink>
        </div>
        <HeroSearch />
        <p className="hero-proof">
          <Star size={16} fill="currentColor" aria-hidden="true" />
          <strong>{stats.rating.toFixed(1)}</strong> average rating <span aria-hidden="true">·</span> <strong>{stats.reviews}</strong> verified reviews <span aria-hidden="true">·</span> Free for boarders
        </p>
      </div>
    </header>
  )
}

function Stat({ label, children }) {
  return (
    <div className="col-6 col-lg-3">
      <p className="stat-num">{children}</p>
      <p className="stat-label">{label}</p>
    </div>
  )
}

function StatsBand({ stats, shown }) {
  return (
    <section aria-label="RoomEase in numbers" className="s-dark stats-band">
      <div className="container">
        <div className="row g-4 text-center reveal-stagger">
          <Stat label="Approved boarding houses">
            <CountUp value={shown(stats.houses)} />
          </Stat>
          <Stat label="Rooms available now">
            <CountUp value={shown(stats.rooms)} />
          </Stat>
          <Stat label="Lowest rent with a free slot">
            <CountUp value={Number.isFinite(stats.lowestOpen) ? stats.lowestOpen : '—'} format={formatPeso} />
          </Stat>
          <Stat label="Verified reviews">
            <CountUp value={stats.reviews} />
          </Stat>
        </div>
      </div>
    </section>
  )
}

// One photo tile. Its photo flies to the room's page when the tile is opened.
function FavoriteTile({ listing, ratingOf }) {
  const to = `/rooms/${listing.id}`
  const photoTransition = useRoomPhotoTransition(to)
  const rating = ratingOf(listing.id)
  return (
    <Link viewTransition to={to} className="frame who-photo" aria-label={`${listing.name}, ${rentLabel(listing)} a month`}>
      <ListingImage listing={listing} kind="room" style={photoTransition} />
      <span className="who-tag">{availabilityOf(listing)}</span>
      <span className="who-caption">
        <strong>{listing.name}</strong>
        <span>
          {rentLabel(listing)} / month · {formatDistance(distanceKm(listing.coords, VSU_COORDS))} to VSU
        </span>
        <span className="d-inline-flex align-items-center gap-1">
          <Star size={13} fill="currentColor" aria-hidden="true" />
          {rating.count ? rating.average.toFixed(1) : 'New'}
        </span>
      </span>
    </Link>
  )
}

// The three best-rated houses and a boarder quote.
function Favorites({ listings, ready, ratingOf, quote }) {
  return (
    <section id="rooms" className="s-pad position-relative">
      <Dots style={{ top: '4.5rem', left: '48%' }} />
      <div className="container">
        <div className="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-5 reveal">
          <div>
            <Eyebrow>Top rated</Eyebrow>
            <h2 className="s-title" style={{ maxWidth: '30rem' }}>
              Boarders’ favorite rooms right now.
            </h2>
          </div>
          <ArrowLink to="/rooms">See all rooms</ArrowLink>
        </div>

        {ready ? (
          <div className="who-grid reveal-stagger">
            <aside className="who-quote">
              <Quote size={44} fill="currentColor" aria-hidden="true" />
              <p className="who-quote-text">“{quote.text}”</p>
              <p className="who-quote-by">{quote.by}</p>
            </aside>
            {listings.map((listing) => (
              <FavoriteTile key={listing.id} listing={listing} ratingOf={ratingOf} />
            ))}
          </div>
        ) : (
          <ListingsLoading className="col-md-6 col-lg-4" />
        )}
      </div>
    </section>
  )
}

function About({ openRooms, ready }) {
  return (
    <section className="s-pad pt-0">
      <div className="container">
        <div className="row gy-5 gx-lg-5 align-items-center">
          <div className="col-lg-6 reveal">
            <div className="about-collage">
              <div className="ac-back">
                <img src={photo('pages/about-story-1')} alt="" loading="lazy" />
              </div>
              <div className="frame ac-front">
                <img src={photo('pages/about-story-2')} alt="" loading="lazy" />
                <Dots style={{ top: '1.25rem', right: '1.25rem', width: '105px', height: '84px', ['--site-dot']: 'rgba(255,255,255,.85)' }} />
              </div>
              <div className="ac-card">
                <p className="stat-num small-num">16 of 19</p>
                <p className="mb-0">boarders we surveyed had made a trip for no free room</p>
              </div>
            </div>
          </div>
          <div className="col-lg-6 position-relative reveal">
            <Dots style={{ top: '-3rem', right: '2rem' }} />
            <Eyebrow>Why RoomEase</Eyebrow>
            <h2 className="s-title">We show you the room, and the answers, before you go.</h2>
            <p className="lede-muted mt-4">
              Every listing carries its rent, house rules and open slots, so a trip is only worth making when a room is actually free{ready && openRooms > 0 ? `. Right now ${openRooms} rooms are open` : ''}.
            </p>
            <ul className="icon-lines">
              <li>
                <BadgeCheck size={30} aria-hidden="true" />
                <span>Every listing is reviewed by an admin first</span>
              </li>
              <li>
                <CalendarCheck size={30} aria-hidden="true" />
                <span>Open slots updated by the landlords themselves</span>
              </li>
            </ul>
            <PillLink to="/about" arrow>
              More about us
            </PillLink>
          </div>
        </div>
      </div>
    </section>
  )
}

function Services() {
  return (
    <section className="s-pad pt-0 position-relative">
      <Dots style={{ top: '-1rem', left: '18%' }} />
      <div className="container">
        <div className="text-center mb-5 reveal">
          <Eyebrow>What you can do</Eyebrow>
          <h2 className="s-title">Everything in one place</h2>
        </div>
        <ServiceCards />
        <p className="text-center mt-5 mb-0 d-flex flex-wrap justify-content-center align-items-center gap-3 reveal">
          <span className="eyebrow m-0" style={{ color: 'var(--ink)' }}>
            See all of our services
          </span>
          <ArrowLink to="/services">Learn more</ArrowLink>
        </p>
      </div>
    </section>
  )
}

function Testimonials({ items, listingById }) {
  if (items.length === 0) return null
  const initials = (name) =>
    name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
  return (
    <section id="reviews" className="s-dark s-pad position-relative">
      <Dots style={{ top: '3rem', left: '52%', ['--site-dot']: 'rgba(255,255,255,.35)' }} />
      <div className="container">
        <div className="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-5 reveal">
          <div>
            <Eyebrow>What boarders say</Eyebrow>
            <h2 className="s-title">Words from our boarders</h2>
          </div>
          <ArrowLink to="/rooms">Find a room</ArrowLink>
        </div>
        <div className="testi-stage">
          <div className="testi-photos reveal" aria-hidden="true">
            <img src={photo('room-types/private-room')} alt="" loading="lazy" />
            <img src={photo('pages/about-story-1')} alt="" loading="lazy" />
          </div>
          <div className="testi-cards reveal-stagger">
            {items.slice(0, 2).map((item) => (
              <figure key={item.id} className="testi-card">
                <Stars value={item.rating} size={18} className="testi-stars" />
                <blockquote>
                  <p>“{item.comment}”</p>
                </blockquote>
                <figcaption>
                  <span className="testi-avatar">{initials(item.name)}</span>
                  <span>
                    <strong>{item.name}</strong>
                    <span>{listingById(item.listingId)?.name}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function Areas({ listings, ready }) {
  return (
    <section id="areas" className="s-pad pt-0 position-relative">
      <Dots style={{ top: '-1rem', left: '38%' }} />
      <div className="container">
        <div className="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-5 reveal">
          <div>
            <Eyebrow>Areas</Eyebrow>
            <h2 className="s-title">Popular places to stay</h2>
          </div>
          <ArrowLink to="/rooms">All areas</ArrowLink>
        </div>
        <div className="row g-4 reveal-stagger">
          {LOCATIONS.map((location) => {
            const here = listings.filter((listing) => listing.area === location.name)
            const lowest = here.length ? Math.min(...here.map((listing) => listing.price)) : null
            return (
              <div key={location.id} className="col-md-6 col-xl-3">
                <article className="area-card">
                  <Link viewTransition to={`/rooms?location=${encodeURIComponent(location.name)}`} className="area-art" aria-label={`Boarding houses in ${location.name}`}>
                    <StreetArt variant={location.art} />
                  </Link>
                  <div className="area-body">
                    <div className="d-flex flex-wrap gap-2 mb-3">
                      <span className="tag-pill">{!ready ? '…' : `${here.length} ${here.length === 1 ? 'house' : 'houses'}`}</span>
                      {lowest !== null && <span className="tag-pill soft">from {formatPeso(lowest)}</span>}
                    </div>
                    <h3>{location.name}</h3>
                    <p>See every approved boarding house in {location.name}, with its rent, rooms and distance to VSU.</p>
                    <ArrowLink to={`/rooms?location=${encodeURIComponent(location.name)}`}>See houses</ArrowLink>
                  </div>
                </article>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default function Landing() {
  const { publicListings, listingsReady, reviews, ratingOf, listingById } = useData()
  // While the listings load from the API, counts show a dash instead of a misleading 0.
  const shown = (value) => (listingsReady ? value : '—')

  const ratedListings = [...publicListings].sort((a, b) => ratingOf(b.id).average - ratingOf(a.id).average)
  const featured = ratedListings.slice(0, 3)
  // With the API, the review numbers and the five-star quotes come from /reviews/highlights.
  const [highlights, setHighlights] = useState(null)
  useEffect(() => {
    if (!USE_API) return undefined
    let current = true
    fetchReviewHighlights().then((result) => current && result.ok && setHighlights(result))
    return () => {
      current = false
    }
  }, [])
  const publicIds = new Set(publicListings.map((listing) => listing.id))
  const publicReviews = reviews.filter((item) => publicIds.has(item.listingId))
  const stats = {
    houses: publicListings.length,
    rooms: publicListings.reduce((sum, listing) => sum + listing.availableRooms, 0),
    reviews: USE_API ? (highlights?.count ?? '—') : publicReviews.length,
    rating: USE_API ? (highlights?.average ?? 0) : publicReviews.length ? publicReviews.reduce((sum, item) => sum + item.rating, 0) / publicReviews.length : 0,
    // What it costs to move in somewhere today, not the cheapest full house.
    lowestOpen: Math.min(...publicListings.filter((listing) => listing.availableRooms > 0).map((listing) => listing.price)),
  }
  const testimonials = USE_API ? (highlights?.reviews ?? []).filter((item) => publicIds.has(item.listingId)) : publicReviews.filter((item) => item.rating === 5).slice(0, 3)
  const first = testimonials[0]
  const quote = first
    ? { text: first.comment, by: `${first.name}, ${listingById(first.listingId)?.name ?? ''}` }
    : { text: 'Only boarders with an approved stay can leave a review.', by: 'How reviews work' }

  return (
    <>
      <Hero stats={stats} />
      <StatsBand stats={stats} shown={shown} />
      <div className="home-sections">
        <Favorites listings={featured} ready={listingsReady} ratingOf={ratingOf} quote={quote} />
        <About openRooms={stats.rooms} ready={listingsReady} />
        <Services />
        <WhyChoose />
        <Gallery listings={publicListings} ready={listingsReady} />
        <Testimonials items={testimonials} listingById={listingById} />
        <CtaCard />
        <Areas listings={publicListings} ready={listingsReady} />
      </div>
    </>
  )
}
