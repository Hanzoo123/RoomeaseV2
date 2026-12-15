import { Link, useLocation } from 'react-router-dom'
import { Check, Scale, Trash2, X } from 'lucide-react'
import { MAX_COMPARE, useData } from '../../context/DataContext'
import { useSitePaths } from '../../context/SitePaths'
import { useToast } from '../../context/ToastContext'
import useBrowseState from '../../hooks/useBrowseState'
import { ListingImage } from '../ui'

export function CompareButton({ listing, className = '' }) {
  const { compare, toggleCompare } = useData()
  const toast = useToast()
  const selected = compare.includes(listing.id)
  const full = !selected && compare.length >= MAX_COMPARE

  function handleClick() {
    if (full) {
      toast(`You can compare up to ${MAX_COMPARE} rooms. Remove one first.`, 'info')
      return
    }
    toggleCompare(listing.id, listing.searchRoom?.id)
    toast(selected ? `${listing.name} removed from compare.` : `Added to compare (${compare.length + 1} of ${MAX_COMPARE}).`, selected ? 'info' : 'success')
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={selected}
      aria-label={selected ? `Remove ${listing.name} from compare` : `Add ${listing.name} to compare`}
      title={full ? `You can compare up to ${MAX_COMPARE} rooms` : selected ? 'Remove from compare' : 'Add to compare'}
      className={`ui-button compare-pick ${selected ? 'ui-button-primary' : 'ui-button-secondary'} ${className}`}
    >
      {selected ? <Check size={16} aria-hidden="true" /> : <Scale size={16} aria-hidden="true" />}
    </button>
  )
}

// Keep the tray on selection pages only. The booking bar owns the same space on details.
const COMPARE_BAR_PAGES = new Set(['/boarder', '/boarder/browse', '/boarder/favorites', '/rooms'])

export function useCompareBarVisible() {
  const { compare } = useData()
  const { pathname } = useLocation()
  return compare.length > 0 && COMPARE_BAR_PAGES.has(pathname.replace(/\/+$/, ''))
}

// Floating tray on room pages showing the rooms picked for comparison.
export function CompareBar() {
  const { compare, listingById, toggleCompare, clearCompare } = useData()
  const paths = useSitePaths()
  const browseState = useBrowseState()
  const visible = useCompareBarVisible()
  if (!visible) return null
  const compareAction = 'ui-button ui-button-small ui-button-primary tw:min-h-11 tw:max-sm:px-2'

  return (
    <div className={`compare-bar ui-panel tw:shadow-lg ${paths.isPublic ? 'compare-bar-centered' : ''}`} role="region" aria-label="Rooms to compare">
      <div className={`ui-panel-body tw:p-2 tw:sm:px-4 tw:flex tw:items-center tw:gap-1 tw:sm:gap-3 ${paths.isPublic ? '' : 'compare-content'}`}>
        <div className="tw:flex tw:gap-1 tw:sm:gap-2">
          {compare.map((id) => {
            const listing = listingById(id)
            if (!listing) return null
            return (
              <button key={id} type="button" className="tw:relative tw:p-0"
                onClick={() => toggleCompare(id)} aria-label={`Remove ${listing.name} from compare`} title={`Remove ${listing.name}`}>
                <span className="thumb-square tw:block tw:size-11">
                  <ListingImage listing={listing} kind="room" />
                </span>
                <span className="compare-remove"><X size={12} aria-hidden="true" /></span>
              </button>
            )
          })}
        </div>
        <p className="ui-small tw:mb-0 tw:hidden tw:sm:block">
          <strong>{compare.length}</strong> of {MAX_COMPARE} selected
        </p>
        <div className="tw:ms-auto tw:flex tw:gap-1 tw:sm:gap-2">
          <button type="button" className="ui-button ui-button-small ui-button-secondary tw:min-h-11 tw:max-sm:size-11 tw:max-sm:p-0"
            onClick={clearCompare} aria-label="Clear comparisons">
            <Trash2 size={16} aria-hidden="true" className="tw:sm:hidden" />
            <span className="tw:hidden tw:sm:inline">Clear</span>
          </button>
          {compare.length < 2 ? (
            <button type="button" className={compareAction} disabled>Compare</button>
          ) : (
            <Link to={paths.compare} state={browseState} className={compareAction}>
              <Scale size={14} aria-hidden="true" className="tw:hidden tw:sm:block" />
              Compare
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
