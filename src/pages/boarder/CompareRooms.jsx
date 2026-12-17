import { Link, useLocation } from 'react-router-dom'
import { Award, Check, Minus, Scale, X } from 'lucide-react'
import { MAX_COMPARE, useData } from '../../context/DataContext'
import { useSitePaths } from '../../context/SitePaths'
import { AMENITIES, availabilityOf, BAYBAY_CENTER, distanceKm, formatDistance, formatPeso, VSU_COORDS } from '../../data/mockData'
import { formatMoveInAmount, moveInTotal } from '../../data/moveInCosts'
import { listingRoomPath, freeSlotsOf, openBedsLabel, reservationRoom } from '../../data/rooms'
import { Stars } from '../../components/reviews/Stars'
import { EmptyState, ListingImage, PageHeader, Tag } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'
import RoomPreview from '../../components/listings/RoomPreview'
import { FavoriteButton } from '../../components/listings/RoomCard'
import { ListingsError } from '../../components/listings/ListingsStatus'
import './discovery.css'

function BestBadge({ children }) {
  return (
    <span className="ui-tag tw:rounded-full ui-tint-success ui-ink-success tw:inline-flex tw:items-center tw:gap-1 tw:mt-1">
      <Award size={12} aria-hidden="true" />
      {children}
    </span>
  )
}

export default function CompareRooms() {
  const { compare, comparedRoomIds, listingById, toggleCompare, clearCompare, ratingOf, ownerOf, listingsReady, listingsError, reloadListings, favorites, toggleFavorite } = useData()
  const paths = useSitePaths()
  const { state } = useLocation()
  const results = { pathname: paths.browse, search: state?.browseSearch }
  const rooms = compare.map(listingById).filter(Boolean)

  const heading = paths.isPublic ? {} : { icon: Scale, eyebrow: 'Shortlist' }

  if (!listingsReady) return <PageSkeleton />
  if (!paths.isPublic && listingsError) return <ListingsError error={listingsError} onRetry={reloadListings} />

  const stats = rooms.map((room) => {
    const selectedId = comparedRoomIds[room.id]
    const availableRoom = reservationRoom(room.roomOptions ?? room.rooms ?? [], selectedId)
    return {
      room,
      availableRoom,
      selectedUnavailable: selectedId != null && !availableRoom,
      path: listingRoomPath(paths.room(room.id), { id: selectedId ?? availableRoom?.id }),
      rating: ratingOf(room.id),
      toVsu: distanceKm(room.coords, VSU_COORDS),
      toTown: distanceKm(room.coords, BAYBAY_CENTER),
    }
  })

  if (rooms.length < 2) {
    return (
      <div className={paths.isPublic ? undefined : 'workspace-compare'}>
        <PageHeader {...heading} title="Compare rooms" subtitle={`Pick 2 to ${MAX_COMPARE} rooms to see them side by side.`} />
        <EmptyState
          icon={Scale}
          title={rooms.length ? 'Add one more room to compare' : 'No rooms selected yet'}
          body={`Tap the compare button (the scale icon) on any room card in ${paths.isPublic ? 'Find a Place to Stay' : 'Browse Rooms'}.`}
          action={
            <Link to={results} state={{ restoreScrollKey: state?.browseKey }} className="ui-button ui-button-primary">
              Browse rooms
            </Link>
          }
        />
        {!paths.isPublic && rooms.length === 1 && (
          <div className="compare-single ui-panel">
            <Link to={stats[0].path} state={state} className="text-reset-link tw:truncate">{rooms[0].name}</Link>
            <button className="ui-button ui-button-secondary" type="button" onClick={clearCompare} aria-label={`Remove ${rooms[0].name} from compare`}>
              <X size={16} aria-hidden="true" /> Remove
            </button>
          </div>
        )}
      </div>
    )
  }

  const lowestPrice = Math.min(...stats.filter(({ availableRoom }) => availableRoom).map(({ availableRoom }) => availableRoom.rent))
  const bestRating = Math.max(...stats.map((item) => item.rating.average))
  const closestVsu = Math.min(...stats.map((item) => item.toVsu))
  const mostRooms = Math.max(...rooms.map((room) => room.availableRooms))

  const rows = [
    {
      label: 'Monthly rent',
      cell: ({ availableRoom }) => !availableRoom ? 'Room unavailable' : (
        <>
          <span className="tw:font-bold">{formatPeso(availableRoom.rent)}</span>
          {availableRoom?.name && <span className="tw:block ui-small tw:text-muted">{availableRoom.name}</span>}
          {availableRoom?.rent === lowestPrice && <BestBadge>Lowest price</BestBadge>}
        </>
      ),
    },
    { label: 'Due at move-in', cell: ({ availableRoom }) => formatMoveInAmount(moveInTotal(availableRoom)) },
    {
      label: 'Rating',
      cell: ({ rating }) =>
        rating.count ? (
          <>
            <Stars value={rating.average} />{' '}
            <span className="ui-small">
              {rating.average.toFixed(1)} ({rating.count})
            </span>
            {rating.average === bestRating && <BestBadge>Top rated</BestBadge>}
          </>
        ) : (
          <span className="tw:text-muted ui-small">No reviews yet</span>
        ),
    },
    {
      label: 'Distance to VSU',
      cell: ({ toVsu }) => (
        <>
          {formatDistance(toVsu)}
          {toVsu === closestVsu && <BestBadge>Closest</BestBadge>}
        </>
      ),
    },
    { label: 'Distance to town center', cell: ({ toTown }) => formatDistance(toTown) },
    { label: 'Location', cell: ({ room }) => room.area },
    { label: 'Room type', cell: ({ room, availableRoom, selectedUnavailable }) => selectedUnavailable ? '—' : availableRoom?.type ?? room.roomType },
    {
      label: 'Availability',
      cell: ({ room, availableRoom }) => (
        <>
          {paths.isPublic ? <Tag>{availabilityOf(room)}</Tag> : (
            <span className="workspace-status" data-state={availableRoom ? 'live' : 'full'}>
              {availableRoom ? openBedsLabel(availableRoom.freeSlots ?? freeSlotsOf(availableRoom)) : 'Room unavailable'}
            </span>
          )}
          <span className="tw:block ui-small tw:text-muted tw:mt-1">
            {room.availableRooms} of {room.totalRooms} rooms · {room.availableSlots} slots
          </span>
          {room.availableRooms === mostRooms && mostRooms > 0 && <BestBadge>Most rooms open</BestBadge>}
        </>
      ),
    },
    ...AMENITIES.map((amenity) => ({
      label: amenity,
      amenity: true,
      cell: ({ room }) =>
        room.amenities.includes(amenity) ? (
          <Check size={18} className="tw:text-success" aria-label="Yes" />
        ) : (
          <Minus size={18} className="tw:text-muted tw:opacity-50" aria-label="No" />
        ),
    })),
    { label: 'Landlord', cell: ({ room }) => ownerOf(room).name },
  ]

  return (
    <div className={paths.isPublic ? undefined : 'workspace-compare'}>
      <PageHeader {...heading}
        title="Compare rooms"
        subtitle="Best values in each row are highlighted."
        actions={
          <>
            {rooms.length < MAX_COMPARE && (
              <Link to={results} state={{ restoreScrollKey: state?.browseKey }} className="ui-button ui-button-secondary">
                Add another room
              </Link>
            )}
            <button type="button" className="ui-button ui-button-danger-outline" onClick={clearCompare}>
              Clear all
            </button>
          </>
        }
      />

      <div className="ui-panel tw:overflow-hidden">
        <div className="ui-table-scroll" tabIndex={paths.isPublic ? undefined : 0}>
          <table className="ui-table tw:align-middle tw:mb-0 compare-table" aria-label="Room comparison">
            <thead>
              <tr>
                <th scope="col" className="compare-label">
                  {paths.isPublic ? <span className="tw:sr-only">Feature</span> : (
                    <div className="compare-summary">
                      <Scale size={22} aria-hidden="true" />
                      <span>{rooms.length} houses</span>
                      <small>Scroll sideways to compare</small>
                    </div>
                  )}
                </th>
                {stats.map(({ room, path, availableRoom }) => (
                  <th key={room.id} scope="col" className="tw:font-normal">
                    <div className="tw:relative">
                      {paths.isPublic ? (
                        <Link to={path} state={state} className="ui-media tw:block tw:rounded-xl tw:overflow-hidden tw:mb-2" aria-label={`View ${room.name}`}>
                          <ListingImage listing={room} kind="room" />
                        </Link>
                      ) : (
                        <>
                          <Link className="compare-cover" to={path} aria-label={`View ${room.name}`}>
                            <RoomPreview listing={{ ...room, searchRoom: availableRoom }} />
                          </Link>
                          <FavoriteButton listing={room} isFavorite={favorites.includes(room.id)} onToggle={toggleFavorite} />
                        </>
                      )}
                      <button
                        type="button"
                        className="ui-button ui-button-small ui-button-light tw:border tw:rounded-[50%] tw:absolute tw:top-0 tw:end-0 tw:m-2 tw:p-1 tw:size-11 tw:leading-none"
                        onClick={() => toggleCompare(room.id)}
                        aria-label={`Remove ${room.name} from compare`}
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <Link to={path} state={state} className="tw:font-semibold text-reset-link" title={room.name}>
                      {room.name}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.label} className={row.amenity && index > 0 && !rows[index - 1].amenity ? 'tw:border-t tw:border-2' : ''}>
                  <th scope="row" className="compare-label ui-small tw:font-medium tw:text-muted">
                    {row.label}
                  </th>
                  {stats.map((item) => (
                    <td key={item.room.id} className="ui-small">
                      {row.cell(item)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <th scope="row" className="compare-label"><span className="tw:sr-only">Open listing</span></th>
                {stats.map(({ room, path, availableRoom }) => (
                  <td key={room.id}>
                    <Link to={path} state={state} className="ui-button ui-button-primary ui-button-small tw:w-full">
                      {availableRoom ? 'View & reserve' : 'View rooms'}
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
