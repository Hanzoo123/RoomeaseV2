import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { prefersReducedMotion } from '../../hooks/useMotion'
import useBrowseState from '../../hooks/useBrowseState'
import { useSitePaths } from '../../context/SitePaths'
import { distanceKm, formatDate, formatDistance, formatPeso, rentLabel, VSU_COORDS } from '../../data/mockData'
import { listingRoomPath, openBedsLabel, previewRent } from '../../data/rooms'
import { RatingBadge } from '../reviews/Stars'
import { ListingImage } from '../ui'
import WorkspaceRoomCard from '../listings/WorkspaceRoomCard'
import MapView from './MapView'

// Browse Rooms map mode: results list beside a map of price pins, linked both ways.
export default function ResultsMap({ listings, distanceOf, originLabel = 'VSU', myLocation }) {
  const { ratingOf } = useData()
  const paths = useSitePaths()
  const browseState = useBrowseState()
  const [hoveredId, setHoveredId] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const itemRefs = useRef({})

  const highlighted = hoveredId ?? selectedId
  const markers = useMemo(
    () => [
      ...listings.map((listing) => ({ id: listing.id, coords: listing.coords, label: !paths.isPublic && !previewRent(listing) ? 'Ask' : formatPeso(listing.searchRoom?.rent ?? listing.price), title: listing.name, active: listing.id === highlighted })),
      ...(myLocation ? [{ id: 'me', kind: 'me', coords: myLocation, label: 'You are here' }] : []),
    ],
    [listings, highlighted, myLocation, paths.isPublic],
  )
  const distanceText = (listing) => `${formatDistance(distanceOf ? distanceOf(listing) : distanceKm(listing.coords, VSU_COORDS))} from ${originLabel}`
  const selected = listings.find((listing) => listing.id === selectedId)

  function selectFromMap(id) {
    if (id === 'me') return
    setSelectedId(id)
    const result = itemRefs.current[id]
    if (!paths.isPublic) result?.querySelector('h2 a')?.focus({ preventScroll: true })
    result?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'instant' : 'smooth' })
  }

  const map = <MapView markers={markers} onMarkerClick={selectFromMap} className="map-split" label="Map of boarding houses" />

  if (!paths.isPublic) {
    return (
      <div className="discovery-map">
        <div className="discovery-pins">{map}</div>
        <ul className="tw:list-none tw:m-0 tw:p-0">
          {listings.map((listing) => (
            <li key={listing.id} ref={(node) => { itemRefs.current[listing.id] = node }}
              data-active={listing.id === highlighted}
              onMouseEnter={() => setHoveredId(listing.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(listing.id)}
              onBlur={() => setHoveredId(null)}>
              <WorkspaceRoomCard listing={listing} distanceText={distanceText(listing)} />
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="ui-grid tw:gutter-4">
      <div className="tw:lg:w-5/12 tw:order-2 tw:lg:order-1">
        <ul className="map-list tw:list-none tw:pl-0 tw:flex tw:flex-col tw:gap-2 tw:mb-0">
          {listings.map((listing) => (
            <li key={listing.id} ref={(node) => (itemRefs.current[listing.id] = node)}>
              <Link
                state={browseState}
                to={listingRoomPath(paths.room(listing.id), listing.searchRoom)}
                className={`ui-panel result-item card-hover tw:p-2 tw:flex tw:flex-row tw:items-center tw:gap-4 text-reset-link ${listing.id === highlighted ? 'active' : ''}`}
                onMouseEnter={() => setHoveredId(listing.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(listing.id)}
                onBlur={() => setHoveredId(null)}
              >
                <div className="thumb-square" style={{ width: '5.5rem', height: '4.5rem' }}>
                  <ListingImage listing={listing} kind="room" />
                </div>
                <div className="tw:grow" style={{ minWidth: 0 }}>
                  <p className="ui-small tw:font-semibold tw:truncate tw:mb-0">{listing.name}</p>
                  <p className="text-xs tw:text-muted tw:mb-1">
                    {listing.area} · {distanceText(listing)}
                  </p>
                  {listing.searchRoom && (
                    <p className="text-xs tw:text-muted tw:mb-1">
                      {listing.searchRoom.type} · {openBedsLabel(listing.searchRoom.freeSlots)}
                    </p>
                  )}
                  <RatingBadge rating={ratingOf(listing.id)} />
                </div>
                <p className="ui-small tw:font-bold tw:text-ink tw:whitespace-nowrap tw:mb-0 tw:pe-2">{listing.searchRoom ? formatPeso(listing.searchRoom.rent) : rentLabel(listing)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="tw:lg:w-7/12 tw:order-1 tw:lg:order-2">
        <div className="sticky-lg">
          {map}
          {selected && (
            <div className="ui-panel map-preview tw:shadow">
              <div className="ui-panel-body tw:p-2 tw:flex tw:items-center tw:gap-4">
                <div className="thumb-square">
                  <ListingImage listing={selected} kind="room" />
                </div>
                <div className="tw:grow" style={{ minWidth: 0 }}>
                  <p className="ui-small tw:font-semibold tw:truncate tw:mb-0">{selected.name}</p>
                  <p className="text-xs tw:text-muted tw:mb-1">
                    {formatPeso(selected.searchRoom?.rent ?? selected.price)} / month · {selected.searchRoom?.type ?? selected.roomType}
                  </p>
                  {selected.searchRoom?.availabilityConfirmedAt && (
                    <p className="text-xs tw:text-muted tw:mb-1">
                      Availability confirmed <time dateTime={selected.searchRoom.availabilityConfirmedAt}>{formatDate(selected.searchRoom.availabilityConfirmedAt)}</time>
                    </p>
                  )}
                  <Link state={browseState} to={listingRoomPath(paths.room(selected.id), selected.searchRoom)} className="ui-button ui-button-small ui-button-primary">
                    View details
                  </Link>
                </div>
                <button type="button" className="ui-button ui-button-link tw:text-muted tw:p-1 tw:self-start" onClick={() => setSelectedId(null)} aria-label="Close preview">
                  <X size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
