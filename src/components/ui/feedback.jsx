import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'

export function ThemeToggle({ className = 'icon-btn' }) {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  return (
    <button type="button" onClick={toggleTheme} className={className} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} title={isDark ? 'Light mode' : 'Dark mode'}>
      {isDark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  )
}

// Loading skeleton shown while a page's code is loading.
export function PageSkeleton() {
  return (
    <div className="ui-skeleton-group" aria-busy="true" aria-label="Loading">
      <span className="ui-skeleton tw:w-1/3 tw:md:w-1/4 tw:rounded-lg tw:mb-2" style={{ height: '1.75rem' }} />
      <span className="ui-skeleton tw:w-7/12 tw:md:w-5/12 tw:rounded-lg tw:block tw:mb-6" />
      <div className="ui-grid tw:gutter-4">
        {[0, 1, 2].map((key) => (
          <div key={key} className="tw:md:w-1/3">
            <div className="ui-panel">
              <span className="ui-skeleton tw:w-full tw:rounded-t-2xl" style={{ height: '9rem' }} />
              <div className="ui-panel-body">
                <span className="ui-skeleton tw:w-2/3 tw:rounded-lg tw:mb-2" />
                <span className="ui-skeleton tw:w-5/12 tw:rounded-lg tw:block tw:mb-4" />
                <span className="ui-skeleton tw:w-full tw:rounded-lg tw:block" style={{ height: '2.25rem' }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function FullPageSpinner() {
  return (
    <div className="tw:min-h-screen tw:flex tw:items-center tw:justify-center bg-page">
      <div className="ui-spinner tw:text-action" role="status">
        <span className="tw:sr-only">Loading…</span>
      </div>
    </div>
  )
}
