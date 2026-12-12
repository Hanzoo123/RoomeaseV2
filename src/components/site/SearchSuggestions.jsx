import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BedDouble, ChevronRight, MapPin, Star } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useSitePaths } from '../../context/SitePaths'
import { formatPeso } from '../../data/mockData'
import { listingRoomPath, openBedsLabel } from '../../data/rooms'
import { prefersReducedMotion } from '../../hooks/useMotion'
import { FavoriteButton } from '../listings/RoomCard'
import { searchListings, topSuggestions } from '../listings/searchListings'
import useMyLocation from '../map/useMyLocation'
import { ListingImage } from '../ui'
import './SearchSuggestions.css'

function Suggestion({ listing }) {
  const { favorites, toggleFavorite, ratingOf } = useData()
  const paths = useSitePaths()
  const room = listing.searchRoom
  const rating = ratingOf(listing.id)
  const rent = room?.rent ?? (listing.totalRooms > 0 ? listing.price : null)

  return (
    <article className="suggestion">
      <Link viewTransition to={listingRoomPath(paths.room(listing.id), room)} className="suggestion-link">
        <div className="suggestion-photo" aria-hidden="true">
          <ListingImage listing={listing} kind="room" />
        </div>
        <div className="suggestion-info">
          <strong className="suggestion-name">{listing.name}</strong>
          <div className="suggestion-line">
            <MapPin size={14} /> <span>{[listing.area, listing.city].filter(Boolean).join(', ')}</span>
            {rating.count > 0 && <span className="suggestion-rating"><Star size={13} fill="currentColor" /> {rating.average.toFixed(1)}</span>}
          </div>
          {room && (
            <div className="suggestion-line">
              <BedDouble size={15} /> {room.type}
              <span className={room.freeSlots ? 'has-beds' : 'no-beds'}>{openBedsLabel(room.freeSlots)}</span>
            </div>
          )}
          <div className="suggestion-price">
            <strong>{rent == null ? 'Ask landlord' : formatPeso(rent)}</strong>
            {rent != null && ' / month'}
            <span>View details <ChevronRight size={15} /></span>
          </div>
        </div>
      </Link>
      <FavoriteButton listing={listing} isFavorite={favorites.includes(listing.id)} onToggle={toggleFavorite} />
    </article>
  )
}

export default function SearchSuggestions({ id, params, leaving }) {
  const panel = useRef(null)
  const list = useRef(null)
  const { publicListings, listingsReady, listingsError, ratingOf, reloadListings } = useData()
  const { position } = useMyLocation()
  const { filters, results } = searchListings(publicListings, params, position, ratingOf)
  const suggestions = topSuggestions(results, filters, ratingOf)
  const count = results.length

  useEffect(() => {
    if (list.current) list.current.scrollTop = 0
  }, [filters.q])

  // The Home search starts near the bottom of the screen. Make room for the
  // dropdown, including when a phone keyboard reduces the visible viewport.
  useEffect(() => {
    if (leaving) return
    const form = panel.current.closest('form')
    const viewport = window.visualViewport
    function reveal() {
      const height = viewport?.height ?? window.innerHeight
      const bottom = form.getBoundingClientRect().bottom - (viewport?.offsetTop ?? 0)
      if (height - bottom < Math.min(height * .54, 430)) {
        form.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'instant' : 'smooth' })
      }
      panel.current.style.setProperty('--visible-height', height + 'px')
    }
    reveal()
    viewport?.addEventListener('resize', reveal)
    return () => viewport?.removeEventListener('resize', reveal)
  }, [leaving])

  return (
    <section id={id} ref={panel} className="hs-suggestions" aria-label="Boarding house suggestions" inert={leaving}
      onMouseDown={(event) => event.preventDefault()}>
      <div className="suggestions-heading" role="status">
        {filters.q ? 'Top results' : 'Suggested houses'}
        {listingsReady && !listingsError && <span>{count} {count === 1 ? 'house' : 'houses'}</span>}
      </div>
      {listingsError ? (
        <div className="suggestions-message">Couldn’t load houses. <button type="button" onClick={() => reloadListings()}>Try again</button></div>
      ) : !listingsReady ? (
        <div className="suggestions-message">Finding boarding houses…</div>
      ) : count === 0 ? (
        <div className="suggestions-message">No matching houses. Try another name, area or filter.</div>
      ) : (
        <>
          <div className="suggestions-list" ref={list}>
            {suggestions.map((listing) => <Suggestion key={listing.id} listing={listing} />)}
          </div>
          <button type="submit" className="suggestions-all" name="showResults">
            {count === 1 ? 'See result' : `See all ${count} results`} <ArrowRight size={16} />
          </button>
        </>
      )}
    </section>
  )
}
