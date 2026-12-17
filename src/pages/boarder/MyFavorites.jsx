import FloatingSelect from '../../components/ui/FloatingSelect'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { formatPeso } from '../../data/mockData'
import { matchListingRooms, previewRent } from '../../data/rooms'
import { Collection } from '../../components/dashboard/Collection'
import WorkspaceRoomCard from '../../components/listings/WorkspaceRoomCard'
import { FavoriteButton } from '../../components/listings/RoomCard'
import { EmptyState, ListingImage, PageHeader, SectionHeader } from '../../components/ui'

function RecentlyViewed({ listings }) {
  const { favorites, toggleFavorite } = useData()
  return (
    <section className="workspace-recent">
      <SectionHeader title="Recently viewed" />
      <div className="workspace-recent-grid">
        {listings.map((listing) => {
          const rent = previewRent(listing)
          return (
            <article key={listing.id} className="ui-panel tw:flex-row tw:items-center tw:p-3 tw:gap-2">
              <Link to={`/boarder/rooms/${listing.id}`} className="tw:flex tw:items-center tw:gap-3 tw:min-w-0 tw:grow text-reset-link">
                <div className="thumb-square"><ListingImage listing={listing} kind="room" /></div>
                <div className="tw:min-w-0">
                  <h3 className="tw:text-sm tw:font-semibold tw:truncate tw:mb-1" title={listing.name}>{listing.name}</h3>
                  <p className="text-xs tw:text-muted tw:truncate tw:mb-0">{listing.area}</p>
                  <p className="text-xs tw:font-medium tw:mb-0">{rent > 0 ? formatPeso(rent) + ' / month' : 'Ask about rent'}</p>
                </div>
              </Link>
              <FavoriteButton listing={listing} isFavorite={favorites.includes(listing.id)} onToggle={toggleFavorite} />
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default function MyFavorites() {
  const { publicListings, listingsReady, listingsError, reloadListings, favorites, favoritesReady, favoritesError, reloadFavorites, recentlyViewed } = useData()
  const [sort, setSort] = useState('saved')
  const byId = new Map(publicListings.map((listing) => [listing.id, listing]))
  const rooms = (ids) => ids.map((id) => byId.get(id)).filter(Boolean).map((listing) => matchListingRooms(listing, {}))
  const saved = rooms(favorites)
  const recent = rooms(recentlyViewed).slice(0, 8)
  if (sort === 'rent') saved.sort((a, b) => (previewRent(a) || Infinity) - (previewRent(b) || Infinity))
  if (sort === 'name') saved.sort((a, b) => a.name.localeCompare(b.name))

  return (
    <>
      <PageHeader title="My Favorites" eyebrow="Shortlist" icon={Heart}
        subtitle="Save rooms here and compare rent, amenities and move-in costs."
        actions={saved.length > 1 && (
          <FloatingSelect label="Sort favorites" value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="saved">Saved order</option>
            <option value="rent">Lowest rent</option>
            <option value="name">Name A–Z</option>
          </FloatingSelect>
        )}
      />
      <Collection ready={listingsReady && favoritesReady} label="your favorites" layout="cards"
        error={listingsError || favoritesError} onRetry={() => Promise.all([reloadListings(), reloadFavorites()])}>
        {saved.length ? (
          <div className="workspace-cards">
            {saved.map((listing) => <WorkspaceRoomCard key={listing.id} listing={listing} />)}
          </div>
        ) : (
          <EmptyState icon={Heart} title="No saved rooms yet" body="Tap the heart on any listing to save it here."
            action={<Link to="/boarder/browse" className="ui-button ui-button-primary">Browse rooms</Link>} />
        )}
        {recent.length > 0 && <RecentlyViewed listings={recent} />}
      </Collection>
    </>
  )
}
