import { useState } from 'react'
import { useSearchParams, useViewTransitionState } from 'react-router-dom'
import { useLingering } from '../../hooks/useMotion'
import { activeFilterCount } from '../listings/filterOptions'
import FiltersDrawer from './FiltersDrawer'
import HeroSearch from './HeroSearch'
import { PageBanner, photo } from './SiteParts'

export default function RoomsBanner() {
  const [params] = useSearchParams()
  const [draft, setDraft] = useState(null)
  const [filters, filtersLeaving] = useLingering(draft)
  // A direct visit has no previous page snapshot to animate from.
  const transitioning = useViewTransitionState('/rooms')
  const [animateEntry] = useState(!transitioning)
  const searchKey = JSON.stringify(['q', 'location', 'roomType', 'max', 'available'].map((key) => params.get(key)))

  return (
    <PageBanner
      current="Find Place to Stay"
      title="Find a Place"
      accent="to Stay"
      lede="Search approved boarding houses by name, barangay, budget and room type, then compare them side by side."
      image={photo('pages/rooms-day-night')}
      dayNight
    >
      <div className={animateEntry ? 'rooms-search-enter' : undefined}>
        <HeroSearch key={searchKey} params={params} onMore={setDraft} filterCount={activeFilterCount(params)} />
      </div>
      {filters && <FiltersDrawer params={filters} onClose={() => setDraft(null)} leaving={filtersLeaving} />}
    </PageBanner>
  )
}
