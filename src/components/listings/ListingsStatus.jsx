import { CloudOff } from 'lucide-react'
import { EmptyState } from '../ui'

// Placeholder cards while the listings load from the API.
export function ListingsLoading({ count = 3, className = 'tw:sm:w-1/2 tw:xl:w-1/3' }) {
  return (
    <div className="ui-grid tw:gutter-6 ui-skeleton-group" aria-busy="true" aria-label="Loading boarding houses">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={className}>
          <div className="ui-panel tw:h-full tw:overflow-hidden">
            <span className="ui-skeleton tw:w-full" style={{ aspectRatio: '16 / 10' }} />
            <div className="ui-panel-body">
              <span className="ui-skeleton tw:w-2/3 tw:rounded-lg" />
              <span className="ui-skeleton tw:w-5/12 tw:rounded-lg tw:mt-2 tw:block" />
              <span className="ui-skeleton tw:w-1/3 tw:rounded-lg tw:mt-4 tw:block" style={{ height: '1.5rem' }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// When the listings couldn't be loaded (e.g. WAMP isn't running).
export function ListingsError({ error, onRetry }) {
  return (
    <EmptyState
      icon={CloudOff}
      title="Boarding houses couldn’t be loaded"
      body={error}
      action={
        <button type="button" className="ui-button ui-button-primary" onClick={onRetry}>
          Try again
        </button>
      }
    />
  )
}
