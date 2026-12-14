import { useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BedDouble, ChevronLeft, ChevronRight, MapPin, Quote, Star } from 'lucide-react'
import { distanceKm, formatDistance, formatPeso, VSU_COORDS } from '../../data/mockData'
import { listingRoomPath, openBedsLabel } from '../../data/rooms'
import { useRoomPhotoTransition } from '../../hooks/useMotion'
import { FavoriteButton } from '../listings/RoomCard'
import { useData } from '../../context/DataContext'
import { Stars } from '../reviews/Stars'
import { ListingImage } from '../ui'

function FeaturedCard({ listing, rating }) {
  const path = `/rooms/${listing.id}`
  const transition = useRoomPhotoTransition(path)
  const { favorites, toggleFavorite } = useData()
  const room = listing.searchRoom
  const distance = listing.coords && formatDistance(distanceKm(listing.coords, VSU_COORDS))
  return (
    <article className="featured-card tw:relative tw:min-w-0 tw:rounded-[1.25rem] tw:border">
      <Link viewTransition to={listingRoomPath(path, room)}>
        <div className="featured-cover tw:relative tw:overflow-hidden tw:aspect-[1.8]">
          <div className="featured-image" style={transition} aria-hidden="true">
            <ListingImage listing={listing} kind="room" />
          </div>
          <span className="featured-availability">{openBedsLabel(room.freeSlots)}</span>
        </div>
        <div className="featured-info tw:flex tw:flex-1 tw:flex-col">
          <div>
            <h3>{listing.name}</h3>
            {rating.count > 0 && (
              <span className="featured-rating tw:inline-flex tw:items-center tw:gap-1 tw:font-semibold tw:text-ink">
                <Star size={15} fill="currentColor" aria-hidden="true" />
                <span className="tw:sr-only">Rated </span>{rating.average.toFixed(1)}
                <span className="tw:sr-only"> out of 5 from </span>
                <span>({rating.count}<span className="tw:sr-only"> reviews</span>)</span>
              </span>
            )}
          </div>
          <p><MapPin size={16} aria-hidden="true" />{listing.area || listing.city}{distance && ` · ${distance} from VSU`}</p>
          <p><BedDouble size={16} aria-hidden="true" />{room.type}</p>
          <div className="featured-price tw:mt-auto tw:items-center tw:border-t tw:pt-3.5">
            {room.rent > 0 ? <span><strong>{formatPeso(room.rent)}</strong> / month</span> : 'Ask about rent'}
            <ArrowRight size={19} aria-hidden="true" />
          </div>
        </div>
      </Link>
      <FavoriteButton listing={listing} isFavorite={favorites.includes(listing.id)} onToggle={toggleFavorite} />
    </article>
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
    <div className="featured-deck reveal" role="group" aria-label="Featured rooms" aria-roledescription="carousel">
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
        <span className="tw:sr-only" aria-live="polite" aria-atomic="true">
          {listings[active].name}, {active + 1} of {count}
        </span>
        {listings.map((listing, i) => <span key={listing.id} className={active === i ? 'current' : ''} aria-hidden="true" />)}
        <button type="button" aria-label="Next room" onClick={() => shuffle(1)}><ChevronRight size={20} /></button>
      </div>
    </div>
  )
}

export function ReviewSpotlight({ reviews }) {
  const [index, setIndex] = useState(0)
  const active = index % reviews.length
  const change = (step) => setIndex((current) => (current + step + reviews.length) % reviews.length)

  return (
    <aside id="reviews" className="featured-review" aria-label="Boarder reviews">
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

export default function FeaturedRooms({ listings, ratingOf }) {
  const picks = listings.slice(0, 3)
  const rated = listings.length >= 3 && picks.every((listing) => ratingOf(listing.id).count > 0)
  return (
    <section id="rooms" className="home-block ui-wrap featured-rooms" aria-labelledby="featured-heading">
      <div className="home-heading reveal">
        <h2 id="featured-heading">{rated ? 'Top-rated houses' : 'Available now'}</h2>
        <Link viewTransition to="/rooms?available=1&sort=rating#room-results">View all <ArrowRight size={18} /></Link>
      </div>
      <FeaturedList listings={picks} ratingOf={ratingOf} />
    </section>
  )
}
