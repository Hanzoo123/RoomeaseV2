import { useState } from 'react'
import { CloudOff, LoaderCircle, RotateCw } from 'lucide-react'
import { EmptyState } from '../ui'

// First-load and retry states are shared by the two listing collections.
export function Collection({ ready, error, onRetry, label, layout, children }) {
  const [retrying, setRetrying] = useState(false)

  async function retry() {
    setRetrying(true)
    try {
      await onRetry()
    } finally {
      setRetrying(false)
    }
  }

  if (!ready) {
    return (
      <div className={`workspace-${layout} ui-skeleton-group`} aria-busy="true" aria-label={`Loading ${label}`}>
        {[0, 1].map((key) => <span key={key} className="ui-skeleton" />)}
      </div>
    )
  }

  if (error) {
    return (
      <div role="alert">
        <EmptyState icon={CloudOff} title={`Couldn’t load ${label}`} body={error} action={
          <button type="button" className="ui-button ui-button-primary" disabled={retrying} onClick={retry}>
            {retrying ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <RotateCw size={16} aria-hidden="true" />}
            {retrying ? 'Retrying…' : 'Try again'}
          </button>
        } />
      </div>
    )
  }

  return children
}

export function MonthlyRent({ amount }) {
  return (
    <span className="workspace-rent">
      {amount ? <><strong>{amount}</strong> / month</> : 'Ask about rent'}
    </span>
  )
}
