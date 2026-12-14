import { useEffect, useId, useRef, useState } from 'react'
import { Check, Navigation, Users, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { formatDistance } from '../../data/mockData'
import { RentBox, SelectBox } from '../listings/FilterFields'
import { AMENITY_GROUPS, STAY_OPTIONS, WITHIN_OPTIONS } from '../listings/filterOptions'
import { FEATURE_ICONS } from '../listings/RoomCard'

const EMPTY = { min: '', max: '', within: '', from: '', stay: '', amenities: [], available: false }

// What the address says about the panel's filters right now.
function readDraft(params) {
  return {
    min: params.get('min') ?? '',
    max: params.get('max') ?? '',
    within: WITHIN_OPTIONS.includes(params.get('within')) ? params.get('within') : '',
    from: params.get('from') === 'center' || params.get('from') === 'me' ? params.get('from') : '',
    stay: STAY_OPTIONS[params.get('stay')] ? params.get('stay') : '',
    amenities: params.get('amenities')?.split(',').filter(Boolean) ?? [],
    available: params.get('available') === '1',
  }
}

// The side panel behind the Filters button. Changes stay in a draft until "Apply filters",
// which writes them to the address (?min=&max=&within=&from=&stay=&amenities=&available=),
// the same filters the page already reads. The search words, area and room type stay in the bar.
export default function FiltersDrawer({ params, onClose, leaving = false }) {
  const [, setParams] = useSearchParams()
  const [draft, setDraft] = useState(() => readDraft(params))
  const titleId = useId()
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  // Focus moves into the panel, the page behind stops scrolling, Escape closes it, and focus
  // goes back to the Filters button afterwards.
  useEffect(() => {
    const opener = document.activeElement
    panelRef.current?.focus()
    document.body.classList.add('modal-open')
    const onKeyDown = (event) => event.key === 'Escape' && onCloseRef.current()
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.classList.remove('modal-open')
      window.removeEventListener('keydown', onKeyDown)
      opener?.focus?.()
    }
  }, [])

  const set = (key) => (value) => setDraft((current) => ({ ...current, [key]: value }))
  const toggleAmenity = (amenity) => set('amenities')(draft.amenities.includes(amenity) ? draft.amenities.filter((item) => item !== amenity) : [...draft.amenities, amenity])
  const priceError = draft.min && draft.max && Number(draft.min) > Number(draft.max)

  function apply() {
    if (priceError) return
    setParams(
      () => {
        const next = new URLSearchParams(params)
        const put = (key, value) => (value ? next.set(key, value) : next.delete(key))
        put('min', draft.min)
        put('max', draft.max)
        put('within', draft.within)
        put('from', draft.from)
        put('stay', draft.stay)
        put('amenities', draft.amenities.join(','))
        put('available', draft.available ? '1' : '')
        return next
      },
      { replace: true, state: { scrollToId: 'room-results' } },
    )
    onClose()
  }

  return (
    <>
      <div className="drawer-backdrop" data-leaving={leaving || undefined} onClick={onClose} />
      <aside ref={panelRef} className="filters-drawer" data-leaving={leaving || undefined} inert={leaving} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <header className="filters-head">
          <h2 id={titleId}>More filters</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close filters">
            <X size={22} aria-hidden="true" />
          </button>
        </header>

        <div className="filters-body">
          <label className={`drawer-switch ${draft.available ? 'is-on' : ''}`}>
            <span className="tw:flex tw:items-center tw:gap-2">
              <Check size={18} aria-hidden="true" />
              Only houses with rooms available
            </span>
            <input type="checkbox" checked={draft.available} onChange={(event) => set('available')(event.target.checked)} />
          </label>

          <section>
            <h3>Rent per month</h3>
            <div className="ui-grid tw:gutter-4">
              <div className="tw:w-1/2">
                <RentBox label="Min rent" value={draft.min} onChange={set('min')} />
              </div>
              <div className="tw:w-1/2">
                <RentBox label="Max rent" value={draft.max} onChange={set('max')} />
              </div>
            </div>
            {priceError && (
              <p role="alert" className="ui-small tw:text-danger tw:mt-2 tw:mb-0">
                Min rent can’t be higher than max rent.
              </p>
            )}
          </section>

          <section>
            <h3>Distance</h3>
            <div className="tw:flex tw:flex-col tw:gap-4">
              <SelectBox label="Distance" icon={Navigation} value={draft.within} onChange={set('within')}>
                <option value="">Any distance</option>
                {WITHIN_OPTIONS.map((km) => (
                  <option key={km} value={km}>
                    Within {formatDistance(Number(km))}
                  </option>
                ))}
              </SelectBox>
              <SelectBox label="Measured from" icon={Navigation} value={draft.from} onChange={set('from')}>
                <option value="">VSU campus</option>
                <option value="center">Baybay town center</option>
                {draft.from === 'me' && <option value="me">My location</option>}
              </SelectBox>
            </div>
          </section>

          <section>
            <h3>Who can stay</h3>
            <SelectBox label="Who can stay" icon={Users} value={draft.stay} onChange={set('stay')}>
              <option value="">Any house</option>
              {Object.entries(STAY_OPTIONS).map(([value, option]) => (
                <option key={value} value={value}>
                  {option.label}
                </option>
              ))}
            </SelectBox>
          </section>

          <section>
            <h3>Amenities</h3>
            <div className="tw:flex tw:flex-col tw:gap-4">
              {AMENITY_GROUPS.map(([group, amenities]) => (
                <div key={group}>
                  <p className="group-label">{group}</p>
                  <div className="tw:flex tw:flex-wrap tw:gap-2">
                    {amenities.map((amenity) => {
                      const Icon = FEATURE_ICONS[amenity]
                      const active = draft.amenities.includes(amenity)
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
              ))}
            </div>
          </section>
        </div>

        <footer className="filters-foot">
          <button type="button" className="pill pill-neutral" onClick={() => setDraft(EMPTY)}>
            Clear
          </button>
          <button type="button" className="pill pill-primary" onClick={apply} disabled={Boolean(priceError)}>
            Apply filters
          </button>
        </footer>
      </aside>
    </>
  )
}
