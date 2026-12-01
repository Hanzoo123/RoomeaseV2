import { MapPin, Search } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { AREAS } from '../../data/mockData'
import { PageBanner, photo } from './SiteParts'

// Banner of Find Place to Stay with the template's search bar. It reads and writes the same
// ?q= and ?location= address filters as the list below, so the two always agree.
export default function RoomsBanner() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const location = params.get('location') ?? ''

  function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const key of ['q', 'location']) {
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
      <form key={`${q}|${location}`} className="search-pill rooms-search" role="search" onSubmit={submit}>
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
        <button type="submit" className="pill pill-primary">
          Search
        </button>
      </form>
    </PageBanner>
  )
}
