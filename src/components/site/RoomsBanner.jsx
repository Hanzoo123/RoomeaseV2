import { useState } from 'react'
import { useLingering } from '../../hooks/useMotion'
import { MapPin, Search, SlidersHorizontal } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { AREAS, ROOM_TYPES } from '../../data/mockData'
import { activeFilterCount } from '../listings/filterOptions'
import FiltersDrawer from './FiltersDrawer'
import { PageBanner, photo } from './SiteParts'

// Banner of Find Place to Stay with the template's search bar: name, area, room type and a
// Filters button that opens the "More filters" panel. Everything reads and writes the same
// address filters (?q= ?location= ?roomType= ...) as the list below, so the two always agree.
export default function RoomsBanner() {
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [filters, filtersLeaving] = useLingering(filtersOpen)
  const q = params.get('q') ?? ''
  const location = params.get('location') ?? ''
  const roomType = params.get('roomType') ?? ''
  const filterCount = activeFilterCount(params)

  function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const key of ['q', 'location', 'roomType']) {
          const value = String(data.get(key) ?? '').trim()
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  }

  return (
    <PageBanner
      current="Find Place to Stay"
      title="Find a Place"
      accent="to Stay"
      lede="Search approved boarding houses by name, barangay, budget and room type, then compare them side by side."
      image={photo('room-types/private-room')}
    >
      {/* Remounts when the address changes (e.g. "Clear filters"), so the boxes never go stale. */}
      <form key={`${q}|${location}|${roomType}`} className="search-pill rooms-search" role="search" onSubmit={submit}>
        <label className="sp-field sp-grow">
          <Search size={20} aria-hidden="true" />
          <span>
            <span className="sp-label">Search</span>
            <input name="q" type="search" defaultValue={q} placeholder="Name, street or barangay" aria-label="Search boarding houses" />
          </span>
        </label>
        <span className="sp-divider" aria-hidden="true" />
        <label className="sp-field">
          <MapPin size={20} aria-hidden="true" />
          <span>
            <span className="sp-label">Where</span>
            <select name="location" defaultValue={location} aria-label="Location">
              <option value="">All of Baybay City</option>
              {AREAS.map((area) => (
                <option key={area}>{area}</option>
              ))}
            </select>
          </span>
        </label>
        <span className="sp-divider" aria-hidden="true" />
        <label className="sp-field">
          <span>
            <span className="sp-label">Room type</span>
            <select name="roomType" defaultValue={roomType} aria-label="Room type">
              <option value="">All room types</option>
              {ROOM_TYPES.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </span>
        </label>
        <button type="button" className="sp-filters" onClick={() => setFiltersOpen(true)} aria-haspopup="dialog">
          <SlidersHorizontal size={17} aria-hidden="true" />
          Filters
          {filterCount > 0 && (
            <span className="sp-count" aria-label={`${filterCount} filters on`}>
              {filterCount}
            </span>
          )}
        </button>
        <button type="submit" className="pill pill-primary">
          Search
        </button>
      </form>
      {filters && <FiltersDrawer onClose={() => setFiltersOpen(false)} leaving={filtersLeaving} />}
    </PageBanner>
  )
}
