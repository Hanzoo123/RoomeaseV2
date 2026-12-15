import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { distanceKm, formatDistance, formatPeso, VSU_COORDS } from '../../data/mockData'
import { ListingsError, ListingsLoading } from '../../components/listings/ListingsStatus'
import { listingRoomPath, matchListingRooms } from '../../data/rooms'
import { RoomListCard } from '../../components/listings/RoomCard'
import { EmptyState, ListingImage, PageHeader, SectionHeader } from '../../components/ui'

export default function MyFavorites() {
  const { publicListings, listingsReady, listingsError, reloadListings, favorites, favoritesReady, favoritesError,
    reloadFavorites, recentlyViewed, toggleFavorite } = useData()
  const saved = publicListings.filter((listing) => favorites.includes(listing.id))
  const recent = recentlyViewed.map((id) => publicListings.find((listing) => listing.id === id))
    .filter(Boolean).map((listing) => matchListingRooms(listing, {}))

  return (
    <div className="tw:flex tw:flex-col tw:gap-12">
      <div>
        <PageHeader title="My Favorites" subtitle="Rooms you’ve saved to compare later." />
        {!listingsReady || !favoritesReady ? (
          <ListingsLoading count={Math.min(Math.max(favorites.length, 1), 3)} />
        ) : listingsError || favoritesError ? (
          <ListingsError error={listingsError || favoritesError} onRetry={listingsError ? reloadListings : reloadFavorites} />
        ) : saved.length > 0 ? (
          <div className="room-results-grid">
            {saved.map((listing) => (
              <div key={listing.id}>
                <RoomListCard
                  listing={matchListingRooms(listing, {})}
                  isFavorite
                  onToggleFavorite={toggleFavorite}
                  distance={`${formatDistance(distanceKm(listing.coords, VSU_COORDS))} from VSU`}
                />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Heart}
            title="No saved rooms yet"
            body="Tap the heart on any listing to save it here."
            action={
              <Link to="/boarder/browse" className="ui-button ui-button-primary">
                Browse rooms
              </Link>
            }
          />
        )}
      </div>

      {recent.length > 0 && (
        <section>
          <SectionHeader title="Recently viewed" />
          <div className="ui-grid tw:gutter-4">
            {recent.slice(0, 8).map((listing) => (
              <div key={listing.id} className="tw:sm:w-1/2 tw:lg:w-1/4">
                <Link to={listingRoomPath(`/boarder/rooms/${listing.id}`, listing.searchRoom)} className="ui-panel tw:h-full tw:p-2 tw:flex tw:flex-row tw:items-center tw:gap-4 text-reset-link">
                  <div className="thumb-square">
                    <ListingImage listing={listing} kind="room" />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p className="ui-small tw:font-semibold tw:truncate tw:mb-0">{listing.name}</p>
                    <p className="text-xs tw:text-muted tw:truncate tw:mb-0">{listing.area}</p>
                    <p className="text-xs tw:font-medium tw:text-ink tw:mb-0">{listing.searchRoom?.freeSlots ? `${formatPeso(listing.searchRoom.rent)}/mo` : 'No open beds'}</p>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
