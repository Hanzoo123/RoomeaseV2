import { lazy, Suspense, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowUpDown, LayoutGrid, LoaderCircle, LocateFixed, Map as MapIcon, MapPin, Navigation, Scale, Search, SearchX, SlidersHorizontal, Users, X } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useSitePaths } from '../../context/SitePaths'
import { AMENITIES, AREAS, BAYBAY_CENTER, distanceKm, formatDistance, formatPeso, ROOM_TYPES } from '../../data/mockData'
import { searchListings, SORTS } from '../../components/listings/searchListings'
import { ListingsError, ListingsLoading } from '../../components/listings/ListingsStatus'
import { FEATURE_ICONS, RoomListCard } from '../../components/listings/RoomCard'
import useBrowseState from '../../hooks/useBrowseState'
import useMyLocation from '../../components/map/useMyLocation'
import { RentBox, SelectBox } from '../../components/listings/FilterFields'
import { STAY_OPTIONS, WITHIN_OPTIONS } from '../../components/listings/filterOptions'
import { EmptyState, Modal, PageHeader } from '../../components/ui'
import WorkspaceRoomCard from '../../components/listings/WorkspaceRoomCard'
import { useLingering } from '../../hooks/useMotion'
import './discovery.css'

const ResultsMap = lazy(() => import('../../components/map/ResultsMap'))

const FAR_FROM_BAYBAY_KM = 30

function AppliedFilters({ filters, onRemove, onClear }) {
  const active = [
    ['q', filters.q && `“${filters.q}”`],
    ['location', filters.location],
    ['roomType', filters.roomType],
    ['min', filters.min && `From ${formatPeso(filters.min)}`],
    ['max', filters.max && `Up to ${formatPeso(filters.max)}`],
    ['available', filters.availableOnly && 'Open beds only'],
    ['stay', STAY_OPTIONS[filters.stay]?.label],
    ['within', filters.within && `Within ${filters.within} km`],
    ['from', filters.from === 'me' ? 'Near me' : filters.from === 'center' && 'Town center'],
    ...filters.amenities.map((name) => ['amenities', name]),
  ].filter(([, label]) => label)
  if (!active.length) return null
  return (
    <div className="browse-applied" role="group" aria-label="Active filters">
      {active.map(([key, label]) => (
        <button key={key + label} type="button" aria-label={`Remove ${label}`} onClick={() => onRemove(key, label)}>
          <span>{label}</span><X size={15} aria-hidden="true" />
        </button>
      ))}
      <button type="button" className="clear-filters" onClick={onClear}>Clear filters</button>
    </div>
  )
}

export default function BrowseRooms() {
  const { publicListings, listingsReady, listingsError, reloadListings, favorites, toggleFavorite, ratingOf, compare } = useData()
  const paths = useSitePaths()
  const browseState = useBrowseState()
  const [params, setParams] = useSearchParams()
  const [filterOpen, setFilterOpen] = useState(false)
  const [filterDialog, leaving] = useLingering(filterOpen)
  const { position, locating, locate } = useMyLocation()

  const { filters, origin, distanceOf, results } = searchListings(publicListings, params, position, ratingOf)
  const farAway = filters.from === 'me' && distanceKm(position, BAYBAY_CENTER) > FAR_FROM_BAYBAY_KM

  function setFilter(key, value) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true, flushSync: !paths.isPublic },
    )
  }

  function findNearMe() {
    locate(() =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.set('from', 'me')
          next.set('sort', 'nearest')
          return next
        },
        { replace: true, flushSync: !paths.isPublic },
      ),
    )
  }

  function toggleAmenity(amenity) {
    const next = filters.amenities.includes(amenity) ? filters.amenities.filter((item) => item !== amenity) : [...filters.amenities, amenity]
    setFilter('amenities', next.join(','))
  }

  const clearFilters = () => setParams(params.get('view') === 'map' ? { view: 'map' } : {}, { replace: true, flushSync: !paths.isPublic })
  const priceError = filters.min && filters.max && Number(filters.min) > Number(filters.max)
  const distanceText = (listing) => `${formatDistance(distanceOf(listing))} from ${origin.label}`
  const hasFilters = [...params.keys()].some((key) => key !== 'sort' && key !== 'view')
  const view = params.get('view') === 'map' ? 'map' : 'grid'

  const sortControl = (
    <label className="tw:flex tw:items-center tw:gap-2 ui-small">
      <ArrowUpDown size={16} className="tw:text-muted" aria-hidden="true" />
      <span className="tw:sr-only">Sort by</span>
      <select
        name="sort"
        value={filters.sort}
        onChange={(event) => setFilter('sort', event.target.value === 'recommended' ? '' : event.target.value)}
        className="ui-select ui-select-small tw:font-medium"
      >
        {Object.entries(SORTS).map(([value, sort]) => (
          <option key={value} value={value}>
            {sort.label}
          </option>
        ))}
      </select>
    </label>
  )

  const actions = (
    <>
      <button type="button" className={`ui-button ${filters.from === 'me' ? 'ui-button-primary' : 'ui-button-outline'}`} onClick={findNearMe} disabled={locating}>
        {locating ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <LocateFixed size={16} aria-hidden="true" />}
        {locating ? 'Finding you…' : 'Near me'}
      </button>
      {paths.isPublic && compare.length > 0 && (
        <Link to={paths.compare} state={browseState} className="ui-button ui-button-outline">
          <Scale size={16} aria-hidden="true" />
          Compare ({compare.length})
        </Link>
      )}
    </>
  )

  return (
    <div className={paths.isPublic ? undefined : 'workspace-discovery'}>
      {paths.isPublic ? (
        <>
          <div className="browse-heading">
            <h2 aria-live="polite">
              {listingsError ? 'Boarding houses' : !listingsReady ? 'Loading boarding houses…' :
                `${results.length} ${results.length === 1 ? 'boarding house' : 'boarding houses'} in Baybay City`}
            </h2>
            <div className="tw:flex tw:flex-wrap tw:gap-2">{actions}</div>
          </div>
          <AppliedFilters filters={filters} onClear={clearFilters}
            onRemove={(key, label) => key === 'amenities' ? toggleAmenity(label) : setFilter(key, '')} />
        </>
      ) : (
        <PageHeader
          title="Browse Rooms"
          icon={MapPin}
          eyebrow="Baybay City"
          subtitle={listingsError ? 'Search approved boarding houses.' : listingsReady
            ? `${publicListings.length} approved boarding ${publicListings.length === 1 ? 'house' : 'houses'} · Straight-line distances from ${origin.label}`
            : 'Loading boarding houses…'}
          actions={actions}
        />
      )}

      {!paths.isPublic && (
        <section className="ui-panel discovery-search" aria-label="Find a room">
          <div className="discovery-controls">
            <div className="input-icon">
              <Search size={16} className="lead-icon" aria-hidden="true" />
              <input
                type="search"
                value={filters.q}
                onChange={(event) => setFilter('q', event.target.value)}
                placeholder="Name, street or barangay"
                aria-label="Search boarding houses"
                className="ui-field tw:rounded-xl"
                style={{ height: '3rem' }}
              />
            </div>
            <button type="button" className="ui-button ui-button-secondary" onClick={() => setFilterOpen(true)} aria-haspopup="dialog">
              <SlidersHorizontal size={16} aria-hidden="true" /> Filters
            </button>
            {sortControl}
          </div>
          <AppliedFilters filters={filters} onClear={clearFilters}
            onRemove={(key, label) => key === 'amenities' ? toggleAmenity(label) : setFilter(key, '')} />
          {filterDialog && (
            <Modal title="Filter rooms" leaving={leaving} onClose={() => setFilterOpen(false)}
              footer={
                <>
                  <button type="button" className="ui-button ui-button-secondary" disabled={!hasFilters} onClick={clearFilters}>Clear filters</button>
                  <button type="button" className="ui-button ui-button-primary" disabled={Boolean(priceError)} onClick={() => setFilterOpen(false)}>
                    Show {results.length} {results.length === 1 ? 'house' : 'houses'}
                  </button>
                </>
              }>
              <div className="discovery-fields">
                <SelectBox label="Location" icon={MapPin} value={filters.location} onChange={(value) => setFilter('location', value)}>
                  <option value="">All of Baybay City</option>
                  {AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </SelectBox>
                <SelectBox label="Room Type" value={filters.roomType} onChange={(value) => setFilter('roomType', value)}>
                  <option value="">Any Type</option>
                  {ROOM_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </SelectBox>
                <RentBox label="Min Rent" value={filters.min} onChange={(value) => setFilter('min', value)} />
                <RentBox label="Max Rent" value={filters.max} onChange={(value) => setFilter('max', value)} />
                <SelectBox label="Distance" icon={Navigation} value={filters.within} onChange={(value) => setFilter('within', value)}>
                  <option value="">Any distance</option>
                  {WITHIN_OPTIONS.map((km) => (
                    <option key={km} value={km}>
                      Within {formatDistance(Number(km))}
                    </option>
                  ))}
                </SelectBox>
                <SelectBox
                  label="Measured from"
                  icon={MapPin}
                  value={filters.from}
                  onChange={(value) => (value === 'me' && !position ? findNearMe() : setFilter('from', value === 'vsu' ? '' : value))}
                >
                  <option value="vsu">VSU campus</option>
                  <option value="center">Baybay town center</option>
                  <option value="me">My location</option>
                </SelectBox>
                <SelectBox label="Who can stay" icon={Users} value={filters.stay} onChange={(value) => setFilter('stay', value)}>
                  <option value="">Any house</option>
                  {Object.entries(STAY_OPTIONS).map(([value, option]) => (
                    <option key={value} value={value}>
                      {option.label}
                    </option>
                  ))}
                </SelectBox>
              </div>
              {priceError && (
                <p role="alert" className="ui-small tw:text-danger tw:mb-0">
                  Min rent can’t be higher than max rent.
                </p>
              )}

              <div>
                <p className="text-xs tw:font-medium tw:text-muted tw:mb-2">Amenities</p>
                <div className="tw:flex tw:flex-wrap tw:gap-2">
                  {AMENITIES.map((amenity) => {
                    const Icon = FEATURE_ICONS[amenity]
                    const active = filters.amenities.includes(amenity)
                    return (
                      <button
                        key={amenity}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleAmenity(amenity)}
                        className={`ui-button ui-button-small tw:rounded-full tw:font-medium ${active ? 'ui-button-primary' : 'ui-button-secondary'}`}
                      >
                        <Icon size={14} aria-hidden="true" />
                        {amenity}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="ui-check ui-small tw:mb-0">
                <input
                  id="available-only"
                  type="checkbox"
                  className="ui-checkbox"
                  checked={filters.availableOnly}
                  onChange={(event) => setFilter('available', event.target.checked ? '1' : '')}
                />
                <label htmlFor="available-only" className="ui-check-label">
                  Only show houses with rooms available
                </label>
              </div>
            </Modal>
          )}
        </section>
      )}

      <div className={paths.isPublic ? 'browse-toolbar' : 'discovery-toolbar'}>
        <p className="ui-small tw:text-muted tw:mb-0" aria-live="polite">
          {paths.isPublic ? <>Straight-line distances from {origin.label}</> :
            listingsReady && !listingsError && <strong>{results.length} {results.length === 1 ? 'result' : 'results'}</strong>}
        </p>
        <div className={paths.isPublic ? 'browse-tools' : 'tw:flex tw:flex-wrap tw:items-center tw:gap-4'}>
          {paths.isPublic && sortControl}
          <div className="ui-button-group" role="group" aria-label="Results view">
            {[
              ['grid', paths.isPublic ? 'List' : 'Grid', LayoutGrid],
              ['map', 'Map', MapIcon],
            ].map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => setFilter('view', value === 'map' ? 'map' : '')}
                className={`ui-button ${view === value ? 'ui-button-primary' : 'ui-button-secondary'}`}
              >
                <Icon size={14} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {farAway && (
        <p className="ui-small tw:text-muted">
          You’re about {formatDistance(distanceKm(position, BAYBAY_CENTER))} from Baybay City, so distances are measured from where you are now.
        </p>
      )}

      {!listingsReady ? (
        <ListingsLoading count={6} />
      ) : listingsError ? (
        <ListingsError error={listingsError} onRetry={reloadListings} />
      ) : results.length > 0 && view === 'map' ? (
        <Suspense fallback={<ListingsLoading count={3} />}>
          <ResultsMap listings={results} distanceOf={distanceOf} originLabel={origin.label} myLocation={filters.from === 'me' ? position : null} />
        </Suspense>
      ) : results.length > 0 && !paths.isPublic ? (
        <div className="workspace-cards">
          {results.map((listing) => (
            <WorkspaceRoomCard key={listing.id} listing={listing} distanceText={distanceText(listing)} />
          ))}
        </div>
      ) : results.length > 0 ? (
        <div className="room-results-grid reveal-stagger">
          {results.map((listing) => (
            <div key={listing.id}>
              <RoomListCard
                listing={listing}
                isFavorite={favorites.includes(listing.id)}
                onToggleFavorite={toggleFavorite}
                distance={distanceText(listing)}
              />
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={SearchX}
          title={hasFilters ? 'No boarding houses match your filters' : 'No boarding houses listed yet'}
          body={hasFilters ? 'Try another location, widen your budget or remove some amenities.' : 'Check back for new listings in Baybay City.'}
          action={hasFilters &&
            <button type="button" onClick={clearFilters} className="ui-button ui-button-primary">
              Clear filters
            </button>
          }
        />
      )}
    </div>
  )
}
