import { useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ChevronLeft, ChevronRight, MapPin, Quote, Star } from 'lucide-react'
import { distanceKm, formatDistance, formatPeso, VSU_COORDS } from '../../data/mockData'
import { listingRoomPath, matchListingRooms } from '../../data/rooms'
import { useRoomPhotoTransition } from '../../hooks/useMotion'
import { ListingsLoading } from '../listings/ListingsStatus'
import { Stars } from '../reviews/Stars'
import { ListingImage } from '../ui'
import { ArrowLink, Eyebrow } from './SiteParts'

function FeaturedCard({ listing, rating }) {
  const path = `/rooms/${listing.id}`
  const transition = useRoomPhotoTransition(path)
  // Keep the advertised price and the room opened by the card in sync with Browse.
  const { searchRoom } = matchListingRooms(listing, {})
  const rent = searchRoom?.rent ?? listing.price
  const open = listing.availableRooms
  return (
    <Link viewTransition to={listingRoomPath(path, searchRoom)} className="featured-card">
      <div className="featured-cover">
        <div className="featured-image" style={transition} aria-hidden="true">
          <ListingImage listing={listing} kind="room" />
        </div>
        <span className={`featured-availability${open ? '' : ' is-full'}`}>
          {open ? `${open} ${open === 1 ? 'room' : 'rooms'} open` : 'Full'}
        </span>
        {rating.count > 0 && (
          <span className="featured-rating">
            <Star size={15} fill="currentColor" aria-hidden="true" />
            <span className="visually-hidden">Rated </span>{rating.average.toFixed(1)}
            <span className="visually-hidden"> out of 5 from {rating.count} {rating.count === 1 ? 'review' : 'reviews'}</span>
          </span>
        )}
      </div>
      <div className="featured-info">
        <h3 title={listing.name}>{listing.name}</h3>
        <p><MapPin size={16} aria-hidden="true" />{listing.area} · {formatDistance(distanceKm(listing.coords, VSU_COORDS))} to VSU</p>
        <div className="featured-price">
          <span>
            {rent ? (
              <>{listing.priceMax > rent && 'From '}<strong>{formatPeso(rent)}</strong> / month</>
            ) : 'Ask about rent'}
          </span>
          <ArrowUpRight size={38} aria-hidden="true" />
        </div>
      </div>
    </Link>
  )
}

const phone = window.matchMedia('(max-width: 767.98px)')
function watchPhone(update) {
  phone.addEventListener('change', update)
  return () => phone.removeEventListener('change', update)
}

function FeaturedList({ listings, ratingOf }) {
  const mobile = useSyncExternalStore(watchPhone, () => phone.matches)
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(0)
  const start = useRef(null)
  const count = listings.length
  const stacked = mobile && count > 1
  const active = index % count

  function shuffle(step) {
    setDirection(step)
    setIndex((i) => (i + step + count) % count)
  }

  function begin(event) {
    start.current = event.touches.length === 1 ? event.touches[0] : null
  }

  function finish(event) {
    const from = start.current
    start.current = null
    if (!from) return
    const to = event.changedTouches[0]
    const dx = to.clientX - from.clientX
    const dy = to.clientY - from.clientY
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      shuffle(dx < 0 ? 1 : -1)
    }
  }

  if (count === 1 && mobile) return <FeaturedCard listing={listings[0]} rating={ratingOf(listings[0].id)} />

  if (!stacked) {
    return (
      <div className="featured-grid reveal-stagger">
        {listings.map((listing) => <FeaturedCard key={listing.id} listing={listing} rating={ratingOf(listing.id)} />)}
      </div>
    )
  }

  return (
    <div className="featured-deck" role="group" aria-label="Featured rooms" aria-roledescription="carousel">
      <div className="featured-stack" data-step={direction} onTouchStart={begin} onTouchEnd={finish}
        onTouchCancel={() => { start.current = null }}>
        {listings.map((listing, i) => {
          const depth = (i - active + count) % count
          return (
            <div className="featured-layer" key={listing.id} data-depth={depth} inert={depth !== 0}>
              <FeaturedCard listing={listing} rating={ratingOf(listing.id)} />
            </div>
          )
        })}
      </div>
      <div className="featured-pager">
        <button type="button" aria-label="Previous room" onClick={() => shuffle(-1)}><ChevronLeft size={20} /></button>
        <span className="visually-hidden" aria-live="polite" aria-atomic="true">
          {listings[active].name}, {active + 1} of {count}
        </span>
        {listings.map((listing, i) => <span key={listing.id} className={active === i ? 'current' : ''} aria-hidden="true" />)}
        <button type="button" aria-label="Next room" onClick={() => shuffle(1)}><ChevronRight size={20} /></button>
      </div>
    </div>
  )
}

function ReviewSpotlight({ reviews }) {
  const [index, setIndex] = useState(0)
  const active = index % reviews.length
  const change = (step) => setIndex((current) => (current + step + reviews.length) % reviews.length)

  return (
    <aside className="featured-review reveal" aria-label="Boarder reviews">
      <Quote className="featured-mark" size={46} fill="currentColor" aria-hidden="true" />
      <div className="featured-quotes" aria-live="polite" aria-atomic="true">
        {reviews.map(({ review, listing }, i) => (
          <figure key={review.id} aria-hidden={i !== active}>
            <blockquote>“{review.comment}”</blockquote>
            <figcaption>
              <Stars value={review.rating} size={15} />
              <strong>{review.name}</strong>
              <Link to={`/rooms/${listing.id}#reviews`}>{listing.name}</Link>
            </figcaption>
          </figure>
        ))}
      </div>
      {reviews.length > 1 && (
        <div className="featured-controls">
          <button type="button" aria-label="Previous review" onClick={() => change(-1)}><ChevronLeft size={20} /></button>
          <button type="button" aria-label="Next review" onClick={() => change(1)}><ChevronRight size={20} /></button>
        </div>
      )}
    </aside>
  )
}

export default function FeaturedRooms({ listings, ready, ratingOf, reviews }) {
  if (ready && !listings.length) return null
  const rated = !ready || listings.some((item) => ratingOf(item.id).count > 0)
  // Only show quotes about these houses. Start with a different quote from the testimonials below.
  const highlights = reviews.toReversed()
    .map((review) => ({ review, listing: listings.find((item) => item.id === review.listingId) }))
    .filter(({ review, listing }) => listing && review.comment?.trim())
  return (
    <section id="rooms" className="s-pad featured-rooms" aria-labelledby="featured-heading">
      <div className="container">
        <div className="featured-header reveal">
          <Eyebrow>{rated ? 'Top rated' : 'Explore Baybay'}</Eyebrow>
          <h2 id="featured-heading" className="s-title">{rated ? 'Boarders’ favorite rooms' : 'Featured rooms'}</h2>
          <ArrowLink to="/rooms">See all rooms</ArrowLink>
        </div>
        {ready ? (
          <FeaturedList listings={listings} ratingOf={ratingOf} />
        ) : (
          <ListingsLoading className="col-md-4" />
        )}
        {highlights.length > 0 && <ReviewSpotlight reviews={highlights} />}
      </div>
    </section>
  )
}
