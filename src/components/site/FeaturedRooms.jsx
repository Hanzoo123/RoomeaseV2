import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BedDouble, ChevronLeft, ChevronRight, MapPin, Pause, Play, Quote } from 'lucide-react'
import { distanceKm, formatDistance, VSU_COORDS } from '../../data/mockData'
import { listingRoomPath, openBedsLabel } from '../../data/rooms'
import { prefersReducedMotion, useInView, useRoomPhotoTransition } from '../../hooks/useMotion'
import { CardHeading, FavoriteButton, MonthlyRent } from '../listings/RoomCard'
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
      <Link viewTransition={!prefersReducedMotion()} to={listingRoomPath(path, room)}>
        <div className="featured-cover tw:relative tw:overflow-hidden tw:aspect-[1.8]">
          <div className="featured-image" style={transition} aria-hidden="true">
            <ListingImage listing={listing} kind="room" />
          </div>
          <span className="featured-availability">{openBedsLabel(room.freeSlots)}</span>
        </div>
        <div className="featured-info tw:flex tw:flex-1 tw:flex-col">
          <CardHeading rating={rating}>{listing.name}</CardHeading>
          <div className="list-card-facts">
            <p><MapPin size={16} aria-hidden="true" />{listing.area || listing.city}{distance && ` · ${distance} from VSU`}</p>
            <p><BedDouble size={16} aria-hidden="true" />{[room.name, room.type].filter(Boolean).join(' · ')}</p>
          </div>
          <div className="featured-price tw:mt-auto tw:flex tw:items-center tw:justify-between tw:gap-2 tw:border-t tw:pt-3">
            <MonthlyRent room={room} />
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

const QUOTE_MS = 6500

export function ReviewSpotlight({ reviews }) {
  const [spotRef, inView] = useInView({ threshold: 0.35 })
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [paused, setPaused] = useState(false)
  const [holding, setHolding] = useState(false)
  const active = index % reviews.length
  const running = reviews.length > 1 && inView && !paused && !holding && !prefersReducedMotion()

  const change = (step) => {
    setDirection(step)
    setIndex((current) => (current + step + reviews.length) % reviews.length)
  }

  useEffect(() => {
    if (!running) return undefined
    const timer = window.setTimeout(() => {
      setDirection(1)
      setIndex((current) => (current + 1) % reviews.length)
    }, QUOTE_MS)
    return () => window.clearTimeout(timer)
  }, [running, active, reviews.length])

  return (
    <aside
      ref={spotRef}
      id="reviews"
      className="featured-review"
      aria-label="Boarder reviews"
      onPointerEnter={() => setHolding(true)}
      onPointerLeave={() => setHolding(false)}
      onFocus={() => setHolding(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHolding(false)
      }}
    >
      <Quote className="featured-mark" size={46} fill="currentColor" aria-hidden="true" />
      <div className="featured-quotes" data-dir={direction} aria-live={running ? 'off' : 'polite'} aria-atomic="true">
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
        <>
          <div className="featured-controls">
            <button
              type="button"
              aria-label={paused ? 'Resume review rotation' : 'Pause review rotation'}
              aria-pressed={paused}
              onClick={() => setPaused((current) => !current)}
            >
              {paused ? <Play size={17} /> : <Pause size={17} />}
            </button>
            <button type="button" aria-label="Previous review" onClick={() => change(-1)}><ChevronLeft size={20} /></button>
            <button type="button" aria-label="Next review" onClick={() => change(1)}><ChevronRight size={20} /></button>
          </div>
          <div className="featured-review-track" aria-hidden="true">
            <span key={active} className={running ? 'is-running' : ''} style={{ '--quote-ms': `${QUOTE_MS}ms` }} />
          </div>
        </>
      )}
    </aside>
  )
}

export default function FeaturedRooms({ listings, ratingOf }) {
  const picks = listings.slice(0, 3)
  const rated = listings.length >= 3 && picks.every((listing) => ratingOf(listing.id).count > 0)
  return (
    <section id="rooms" className="home-band home-band--tinted featured-rooms" aria-labelledby="featured-heading">
      <div className="ui-wrap">
        <div className="home-heading reveal">
          <div className="home-heading-copy">
            <span className="home-eyebrow">Featured stays</span>
            <h2 id="featured-heading">{rated ? 'Top-rated houses' : 'Available now'}</h2>
            <p className="home-subhead">Approved boarding houses with open beds, clear monthly rates and boarder ratings.</p>
          </div>
          <Link viewTransition={!prefersReducedMotion()} to="/rooms?available=1&sort=rating#room-results">View all <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
        <FeaturedList listings={picks} ratingOf={ratingOf} />
      </div>
    </section>
  )
}
