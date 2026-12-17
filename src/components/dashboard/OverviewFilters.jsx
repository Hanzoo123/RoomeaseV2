import { useSlidingIndicator } from '../../hooks/useSlidingIndicator'

// Filter buttons change the data in the same panel. Keep their pressed state and native keyboard behavior.
export default function OverviewFilters({ label, value, children }) {
  const ref = useSlidingIndicator(value, 'button', 'aria-pressed')
  return (
    <div ref={ref} className="overview-tabs" role="group" aria-label={label}>
      {children}
    </div>
  )
}
