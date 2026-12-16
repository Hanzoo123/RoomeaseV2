import { prefersReducedMotion } from '../../hooks/useMotion'
import StatusPage from '../StatusPage'
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Ban, CircleAlert, ImagePlus, LoaderCircle, Star, X } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { AMENITIES, AREA_CENTERS, AREAS, GENDER_POLICIES, PAYMENT_METHODS, UTILITIES } from '../../data/mockData'
import { resizeImage } from '../../data/images'
import MapView from '../../components/map/MapView'
import { FEATURE_ICONS } from '../../components/listings/RoomCard'
import { ListingsError } from '../../components/listings/ListingsStatus'
import { SelectField, TextArea, TextField } from '../../components/ui/form'
import { EmptyState, Notice, PageHeader } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'
import { formRoom, roomErrors, roomValues } from '../../data/rooms'
import RoomsEditor from './RoomsEditor'
import { heldBedErrors } from './propertyInventory'
import usePropertyEdits, { focusPropertyError } from './usePropertyEdits'
import { NewListing, DraftStatus } from './ListingDraft'
import useListingDraft from './useListingDraft'
import PinTools from './PinTools'
import { ListingSteps, ListingPreview, ListingSummary } from './ListingGuide'
import './property-workspace.css'
import './listing-guide.css'

const sections = [
  ['property-info', 'Basic information'],
  ['property-pin', 'Map pin'],
  ['edit-rooms', 'Rooms and pricing'],
  ['property-amenities', 'Amenities'],
  ['property-terms', 'Stay terms'],
  ['property-bills', 'Bills and utilities'],
  ['property-photos', 'Photos'],
]

const EMPTY = {
  name: '',
  area: AREAS[0],
  address: '',
  amenities: [],
  description: '',
  photos: [],
  coords: AREA_CENTERS[AREAS[0]],
  curfew: '',
  minimumStayMonths: '',
  paymentMethods: [],
  genderPolicy: 'any',
  visitorsAllowed: null,
  cookingAllowed: null,
  petsAllowed: null,
  // Edited as one rule per line, saved as a list.
  houseRulesText: '',
  // { [utility name]: how it is billed } for the bills the landlord ticks.
  utilities: {},
}

const CURFEWS = ['8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM', '10:30 PM', '11:00 PM', '11:30 PM', '12:00 AM']
const MINIMUM_STAYS = Array.from({ length: 24 }, (_, i) => i + 1)
const MAX_RULES = 10

const MAX_PHOTOS = 5

const rulesFrom = (text) =>
  text
    .split('\n')
    .map((line) => line.replace(/^[-•*\s]+/, '').trim())
    .filter(Boolean)

// Field names the API uses that the form calls something else.
const SERVER_FIELDS = { houseRules: 'houseRulesText' }
const isRoomError = (key) => key === 'rooms' || key.startsWith('rooms.')

function sectionFor(key) {
  if (['name', 'address', 'area', 'description', 'coords'].includes(key)) return 0
  if (isRoomError(key)) return 1
  if (key.startsWith('photos')) return 3
  return 2
}

function validate(form, listings, existing) {
  const errors = roomErrors(form.rooms)
  if (!form.name.trim()) errors.name = 'Enter the name of your boarding house.'
  else if (listings.some((item) => item.id !== existing?.id && item.name.trim().toLowerCase() === form.name.trim().toLowerCase())) {
    errors.name = 'You already have a property with this name. Use a different name or edit the original listing.'
  }
  if (!form.address.trim()) errors.address = 'Enter the street address so boarders can find it.'
  if (form.amenities.length === 0) errors.amenities = 'Pick at least one amenity.'
  const rules = rulesFrom(form.houseRulesText)
  if (rules.length > MAX_RULES) errors.houseRulesText = `Keep it to ${MAX_RULES} rules or fewer.`
  else if (rules.some((rule) => rule.length > 120)) errors.houseRulesText = 'Keep each rule under 120 characters.'
  if (Object.values(form.utilities).some((billing) => billing.length > 60)) errors.utilities = 'Keep each billing note under 60 characters.'
  return errors
}

function ListingForm({ existing: listingAtRender, source, onReset }) {
  const [existing] = useState(listingAtRender)
  const navigate = useNavigate()
  const { hash } = useLocation()
  const editingRooms = Boolean(existing && (hash === '#edit-rooms' || hash.startsWith('#edit-room-')))
  const { saveListing, incomingReservations, myListings } = useData()
  const toast = useToast()

  const restored = source?.record
  const [form, setForm] = useState(() =>
    existing
      ? {
          ...EMPTY,
          ...existing,
          coords: existing.coords ?? AREA_CENTERS[existing.area] ?? EMPTY.coords,
          photos: existing.photos ?? [],
          rooms: (existing.rooms ?? []).map((room) => ({
            ...formRoom(room),
            hasReservationHistory: room.hasReservationHistory || incomingReservations.some((r) => r.listingId === existing.id && r.roomId === room.id),
          })),
          curfew: existing.curfew ?? '',
          minimumStayMonths: existing.minimumStayMonths ? String(existing.minimumStayMonths) : '',
          houseRulesText: (existing.houseRules ?? []).join('\n'),
          utilities: Object.fromEntries((existing.utilities ?? []).map((utility) => [utility.name, utility.billing ?? ''])),
        }
      : restored
        ? { ...EMPTY, ...restored.form, rooms: restored.form.rooms.map(formRoom) }
        : { ...EMPTY, rooms: [formRoom({ name: 'Room 1' })] },
  )
  const [step, setStep] = useState(restored?.step ?? 0)
  const [initial] = useState(form)
  const [errors, setErrors] = useState({})
  const [checked, setChecked] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [processingPhotos, setProcessingPhotos] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [pinMoved, setPinMoved] = useState(restored?.pinMoved ?? Boolean(existing?.coords))
  const draft = useListingDraft(source, form, step, pinMoved)
  const markSaved = usePropertyEdits(saving || processingPhotos || (existing ? initial !== form : draft.busy))
  const pinMarkers = useMemo(() => [{ id: 'pin', kind: 'boarding-house', coords: form.coords, label: form.name.trim() || 'Your boarding house', active: true }], [form.coords, form.name])

  const resubmitting = existing?.approval === 'Rejected'

  // Editing a field clears its error; the rest are re-checked on submit.
  const setField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors(({ [key]: _cleared, ...rest }) => rest)
  }
  const set = (key) => (event) => setField(key, event.target.value)
  // Until the landlord drops a pin, the pin follows the chosen area.
  const setArea = (event) => {
    setErrors(({ coords: _coords, area: _area, ...rest }) => rest)
    const area = event.target.value
    setForm((current) => ({ ...current, area, coords: pinMoved ? current.coords : AREA_CENTERS[area] }))
  }
  const pickPin = (coords) => {
    setPinMoved(true)
    setField('coords', coords)
  }
  const setRooms = (rooms) => {
    setForm((current) => ({ ...current, rooms }))
    setErrors((current) => {
      const rest = Object.fromEntries(Object.entries(current).filter(([key]) => !isRoomError(key)))
      return checked ? { ...rest, ...roomErrors(rooms) } : rest
    })
  }

  function toggleAmenity(amenity) {
    setErrors(({ amenities: _cleared, ...rest }) => rest)
    setForm((current) => ({
      ...current,
      amenities: current.amenities.includes(amenity) ? current.amenities.filter((item) => item !== amenity) : [...current.amenities, amenity],
    }))
  }

  async function handlePhotos(event) {
    const files = [...(event.target.files ?? [])]
    event.target.value = ''
    if (!files.length || processingPhotos || saving) return
    setProcessingPhotos(true)
    const room = MAX_PHOTOS - form.photos.length
    const images = files.filter((file) => file.type.startsWith('image/'))
    const problems = []
    if (images.length < files.length) problems.push('Only image files can be added.')
    if (images.length > room) problems.push(`You can add up to ${MAX_PHOTOS} photos.`)
    const accepted = images.slice(0, Math.max(room, 0)).filter((file) => {
      if (file.size <= 10 * 1024 * 1024) return true
      problems.push(`${file.name} is larger than 10 MB.`)
      return false
    })
    const added = []
    for (const file of accepted) {
      try {
        added.push(await resizeImage(file))
      } catch {
        problems.push(`${file.name} couldn’t be read.`)
      }
    }
    if (added.length) setForm((current) => ({ ...current, photos: [...current.photos, ...added].slice(0, MAX_PHOTOS) }))
    setPhotoError(problems.join(' '))
    setProcessingPhotos(false)
  }

  const removePhoto = (position) => {
    setPhotoError('')
    setForm((current) => ({ ...current, photos: current.photos.filter((_, index) => index !== position) }))
  }
  const makeCover = (position) =>
    setForm((current) => ({ ...current, photos: [current.photos[position], ...current.photos.filter((_, index) => index !== position)] }))

  // Shows the first problem, wherever it is on the long form.
  const showErrors = (nextErrors) => {
    const first = Math.min(...Object.keys(nextErrors).map(sectionFor))
    if (!existing && Number.isFinite(first)) setStep(first)
    setErrors(existing ? nextErrors : Object.fromEntries(Object.entries(nextErrors).filter(([key]) => sectionFor(key) === first)))
    focusPropertyError()
  }

  function goTo(target) {
    if (saving || processingPhotos || target === step) return
    if (target > step) {
      const issues = Object.fromEntries(Object.entries(validate(form, myListings, existing)).filter(([key]) => sectionFor(key) < target))
      if (target > 1) setChecked(true)
      if (Object.keys(issues).length) return showErrors(issues)
    }
    setStep(target)
    setErrors({})
    requestAnimationFrame(() => {
      const nav = document.querySelector('.listing-steps')
      nav?.focus({ preventScroll: true })
      nav?.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'instant' : 'smooth' })
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving || processingPhotos) return
    if (!existing && step < 3) return goTo(step + 1)
    setChecked(true)
    setSaveError('')
    const nextErrors = { ...validate(form, myListings, existing), ...heldBedErrors(form.rooms, incomingReservations, existing?.id) }
    if (Object.keys(nextErrors).length) {
      showErrors(nextErrors)
      return
    }
    setErrors({})

    const fields = {
      name: form.name.trim(),
      area: form.area,
      address: form.address.trim(),
      rooms: form.rooms.map(roomValues),
      amenities: AMENITIES.filter((amenity) => form.amenities.includes(amenity)),
      description: form.description.trim(),
      photos: form.photos,
      coords: form.coords,
      curfew: form.curfew || null,
      minimumStayMonths: form.minimumStayMonths ? Number(form.minimumStayMonths) : null,
      paymentMethods: PAYMENT_METHODS.filter((method) => form.paymentMethods.includes(method)),
      genderPolicy: form.genderPolicy,
      visitorsAllowed: form.visitorsAllowed,
      cookingAllowed: form.cookingAllowed,
      petsAllowed: form.petsAllowed,
      houseRules: rulesFrom(form.houseRulesText),
      utilities: UTILITIES.filter((name) => name in form.utilities).map((name) => ({ name, billing: form.utilities[name].trim() || 'Included in rent' })),
    }
    setSaving(true)
    const result = await saveListing(fields, existing)
    if (!result.ok) {
      setSaving(false)
      setSaveError(result.fields ? '' : result.error)
      if (result.fields) {
        const fromServer = Object.fromEntries(Object.entries(result.fields).map(([key, message]) => [SERVER_FIELDS[key] ?? key, message]))
        if (fromServer.photos) setPhotoError(fromServer.photos)
        showErrors(fromServer)
      } else {
        requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : 'smooth' }))
      }
      return
    }
    if (!existing && source.key && !(await draft.clear())) {
      toast('Listing submitted. A separate draft may still be on this device.', 'info')
    } else toast(result.resubmitted ? 'Changes saved and sent back for review.' : existing ? 'Listing updated.' : 'Listing submitted for review.')
    markSaved()
    navigate(editingRooms ? '/landlord/availability' : `/landlord/listings/${result.id}`)
  }

  const togglePayment = (method) => {
    setErrors(({ paymentMethods: _methods, ...rest }) => rest)
    setForm((current) => ({
      ...current,
      paymentMethods: current.paymentMethods.includes(method) ? current.paymentMethods.filter((item) => item !== method) : [...current.paymentMethods, method],
    }))
  }
  const toggleUtility = (name) => {
    setErrors(({ utilities: _cleared, ...rest }) => rest)
    setForm((current) => {
      const { [name]: removed, ...rest } = current.utilities
      return { ...current, utilities: removed === undefined ? { ...current.utilities, [name]: '' } : rest }
    })
  }
  const setBilling = (name, billing) => {
    setErrors(({ utilities: _cleared, ...rest }) => rest)
    setForm((current) => ({ ...current, utilities: { ...current.utilities, [name]: billing } }))
  }

  const errorCount = Object.keys(errors).filter((key) => !key.startsWith('photos')).length
  const backTo = existing ? `/landlord/listings/${existing.id}` : '/landlord/listings'

  return (
    <div className="property-workspace property-editor">
      <PageHeader
        back={
          <Link to={backTo} className="property-back overview-date">
            <ArrowLeft size={16} aria-hidden="true" />
            My Boarding Houses
          </Link>
        }
        title={existing ? `Edit ${existing.name}` : 'Add New Listing'}
        subtitle={
          resubmitting
            ? 'Fix what the admin asked for, then save to send it back for review.'
            : existing?.approval === 'Approved'
              ? 'Changes are visible to boarders right away.'
              : existing
                ? 'It’s still waiting for an admin’s review. Your changes are included.'
                : 'New listings are reviewed by an admin before boarders can see them.'
        }
      />

      {!existing && <DraftStatus draft={draft} saving={saving || processingPhotos} onReset={onReset} />}
      {!existing && <ListingSteps step={step} onStep={goTo} disabled={saving || processingPhotos} />}
      <div className="property-editor-grid" data-step={existing ? undefined : step}>
      {existing ? <nav className="ui-panel property-index" aria-label="Listing sections">
        {sections.map(([id, label], index) => (
          <a key={id} href={'#' + id} onClick={(event) => {
            event.preventDefault()
            const section = document.getElementById(id)
            section.focus({ preventScroll: true })
            section.scrollIntoView()
          }}>
            <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{label}
          </a>
        ))}
      </nav> : <ListingPreview form={form} />}
      <form onSubmit={handleSubmit} noValidate className="property-stack" inert={saving}>
        {resubmitting && existing.rejectionReason && (
          <div className="ui-notice ui-notice-danger ui-small tw:flex tw:gap-2 tw:mb-0">
            <CircleAlert size={16} className="tw:shrink-0 tw:mt-1" aria-hidden="true" />
            <span>
              <strong className="tw:block tw:mb-1">Admin feedback</strong>{existing.rejectionReason}
            </span>
          </div>
        )}
        {saveError && <Notice tone="error">{saveError}</Notice>}
        {errorCount > 0 && <Notice tone="error">Please fix the {errorCount === 1 ? 'highlighted field' : `${errorCount} highlighted fields`} below.</Notice>}

        {(existing || step === 0) && <>
        <section className="ui-panel" id="property-info" tabIndex={-1}>
          <div className="ui-panel-body property-pad tw:flex tw:flex-col tw:gap-4">
            <div>
              <h2 className="overview-title tw:mb-1">Basic information</h2>
              <p className="ui-small tw:text-muted tw:mb-0">Enter the name on your sign and the address boarders should use to find you.</p>
            </div>
            <TextField id="name" maxLength={150} label="Boarding house name" required placeholder="e.g. Sunrise Boarding House" value={form.name} onChange={set('name')} error={errors.name} />
            <div className="ui-grid tw:gutter-4">
              <div className="tw:sm:w-1/2">
                <SelectField id="area" label="Location" error={errors.area} value={form.area} onChange={setArea}>
                  {AREAS.map((area) => (
                    <option key={area}>{area}</option>
                  ))}
                </SelectField>
              </div>
              <div className="tw:sm:w-1/2">
                <TextField id="address" maxLength={255} label="Street address" required placeholder="e.g. 12 Rizal St., Zone 3" value={form.address} onChange={set('address')} error={errors.address} />
              </div>
            </div>
            <TextArea
              id="description"
              error={errors.description}
              label="Description (optional)"
              placeholder="A five-minute walk from the VSU gate. Each room has a desk, a fan and a lockable cabinet."
              hint={`Mention nearby landmarks, transport and shared spaces. ${form.description.length} / 2,000`}
              rows={3}
              maxLength={2000}
              value={form.description}
              onChange={set('description')}
            />
          </div>
        </section>

        <section className="ui-panel" id="property-pin" tabIndex={-1}>
          <div className="ui-panel-body property-pad">
            <h2 className="overview-title tw:mb-1">Map pin</h2>
            <p className="ui-small tw:text-muted tw:mb-4">{pinMoved ? 'Check that the pin marks the entrance. Tap the map to adjust it.' : 'The pin starts at the area center. Tap your entrance on the map to show accurate distances.'}</p>
            {errors.coords && <p className="ui-field-error" tabIndex={-1} role="alert">{errors.coords}</p>}
            <PinTools onPick={pickPin} />
            <MapView
              markers={pinMarkers}
              onMapClick={pickPin}
              style={{ height: '16rem', cursor: 'crosshair' }}
              label="Pick the location of your boarding house"
            />
            <div className="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2 tw:mt-2">
              <span className="text-xs tw:text-muted">
                {form.coords[0].toFixed(5)}, {form.coords[1].toFixed(5)}
              </span>
              <button
                type="button"
                className="ui-button ui-button-small ui-button-secondary"
                onClick={() => {
                  setErrors(({ coords: _coords, ...rest }) => rest)
                  setPinMoved(false)
                  setForm((current) => ({ ...current, coords: AREA_CENTERS[current.area] }))
                }}
              >
                Reset to {form.area}
              </button>
            </div>
          </div>
        </section>

        </>}
        {(existing || step === 1) && <section className="ui-panel" id="edit-rooms" tabIndex={-1}>
          <div className="ui-panel-body property-pad tw:flex tw:flex-col tw:gap-4">
            <h2 className="overview-title tw:mb-0">Rooms and pricing</h2>
            <RoomsEditor rooms={form.rooms} errors={errors} onChange={setRooms} />
            {editingRooms && <button type="submit" className="ui-button ui-button-primary tw:self-start" disabled={saving || processingPhotos}>
              {saving ? 'Saving…' : resubmitting ? 'Save and resubmit' : 'Save room changes'}
            </button>}
          </div>
        </section>}

        {(existing || step === 2) && <>
        <section className="ui-panel" id="property-amenities" tabIndex={-1}>
          <div className="ui-panel-body property-pad">
            <h2 className="overview-title tw:mb-1">Amenities</h2>
            <p className="ui-small tw:text-muted tw:mb-4">Choose at least one feature available to boarders. Explain any extra charges under bills.</p>
            <div className="property-amenities">
              {AMENITIES.map((amenity) => {
                const Icon = FEATURE_ICONS[amenity]
                const checked = form.amenities.includes(amenity)
                return (
                  <div key={amenity}>
                    <label className={`choice ${checked ? 'checked' : ''}`}>
                      <input type="checkbox" className="ui-checkbox" checked={checked} onChange={() => toggleAmenity(amenity)} />
                      <Icon size={16} className="tw:text-muted" aria-hidden="true" />
                      {amenity}
                    </label>
                  </div>
                )
              })}
            </div>
            {errors.amenities && <div className="ui-field-error tw:block" tabIndex={-1} role="alert">{errors.amenities}</div>}
          </div>
        </section>

        <section className="ui-panel" id="property-terms" tabIndex={-1}>
          <div className="ui-panel-body property-pad tw:flex tw:flex-col tw:gap-4">
            <div>
              <h2 className="overview-title tw:mb-1">Stay terms</h2>
              <p className="ui-small tw:text-muted tw:mb-0">Choose your policies and payment options. Use “Ask landlord” for rules you discuss individually.</p>
            </div>
            <div className="ui-grid tw:gutter-4">
              <div className="tw:sm:w-1/3">
                <SelectField id="genderPolicy" error={errors.genderPolicy} label="Who can stay" value={form.genderPolicy} onChange={set('genderPolicy')}>
                  {Object.entries(GENDER_POLICIES).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="tw:sm:w-1/3">
                <SelectField id="curfew" error={errors.curfew} label="Curfew" value={form.curfew} onChange={set('curfew')}>
                  <option value="">No curfew</option>
                  {[...new Set([...CURFEWS, ...(form.curfew ? [form.curfew] : [])])].map((time) => (
                    <option key={time} value={time}>
                      Gate closes {time}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="tw:sm:w-1/3">
                <SelectField id="minimumStay" error={errors.minimumStayMonths} label="Minimum stay" value={form.minimumStayMonths} onChange={set('minimumStayMonths')}>
                  <option value="">No minimum</option>
                  {[...new Set([...MINIMUM_STAYS, ...(form.minimumStayMonths ? [Number(form.minimumStayMonths)] : [])])]
                    .sort((a, b) => a - b)
                    .map((months) => (
                      <option key={months} value={String(months)}>
                        {months} {months === 1 ? 'month' : 'months'}
                        {months === 5 ? ' (one semester)' : ''}
                      </option>
                    ))}
                </SelectField>
              </div>
            </div>
            <div className="ui-grid tw:gutter-4">
              {[
                ['visitorsAllowed', 'Visitors'],
                ['cookingAllowed', 'Cooking'],
                ['petsAllowed', 'Pets'],
              ].map(([key, label]) => (
                <div key={key} className="tw:sm:w-1/3">
                  <SelectField id={key} label={label} error={errors[key]} value={String(form[key] ?? '')}
                    onChange={({ target }) => setField(key, target.value === '' ? null : target.value === 'true')}>
                    <option value="">Ask landlord</option>
                    <option value="true">Allowed</option>
                    <option value="false">Not allowed</option>
                  </SelectField>
                </div>
              ))}
            </div>
            <fieldset>
              <legend className="ui-label tw:mb-2">Payment accepted</legend>
              <div className="tw:flex tw:flex-wrap tw:gap-2">
                {PAYMENT_METHODS.map((method) => (
                  <label key={method} className={`choice ${form.paymentMethods.includes(method) ? 'checked' : ''}`} style={{ width: 'auto' }}>
                    <input type="checkbox" className="ui-checkbox" checked={form.paymentMethods.includes(method)} onChange={() => togglePayment(method)} />
                    {method}
                  </label>
                ))}
              </div>
              {errors.paymentMethods && <div className="ui-field-error">{errors.paymentMethods}</div>}
            </fieldset>
            <TextArea
              id="houseRulesText"
              label="House rules"
              hint={`One rule per line, up to ${MAX_RULES}. Include quiet hours and any guest restrictions.`}
              rows={4}
              placeholder={'Visitors in the lobby only, until 8 PM\nNo smoking inside the house\nRent is due every 5th of the month'}
              value={form.houseRulesText}
              onChange={set('houseRulesText')}
              error={errors.houseRulesText}
            />
          </div>
        </section>

        <section className="ui-panel" id="property-bills" tabIndex={-1}>
          <div className="ui-panel-body property-pad">
            <h2 className="overview-title tw:mb-1">Bills and what’s included</h2>
            <p className="ui-small tw:text-muted tw:mb-4">Select a bill to include it in rent, or enter how you charge for it. Leave a bill unchecked if you haven’t set its price.</p>
            <ul className="tw:list-none tw:pl-0 tw:flex tw:flex-col tw:gap-2 tw:mb-0">
              {UTILITIES.map((name) => {
                const included = name in form.utilities
                return (
                  <li key={name} className="ui-grid tw:gutter-2 tw:items-center">
                    <div className="tw:sm:w-5/12">
                      <label className={`choice ${included ? 'checked' : ''}`}>
                        <input type="checkbox" className="ui-checkbox" checked={included} onChange={() => toggleUtility(name)} />
                        {name}
                      </label>
                    </div>
                    <div className="tw:sm:w-7/12">
                      <input
                        className="ui-field"
                        aria-label={`How ${name.toLowerCase()} is billed`}
                        placeholder={included ? 'Included in rent' : 'Ask landlord'}
                        list="billing-options"
                        disabled={!included}
                        maxLength={60}
                        value={form.utilities[name] ?? ''}
                        onChange={(event) => setBilling(name, event.target.value)}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
            <datalist id="billing-options">
              <option value="Included in rent" />
              <option value="Split among boarders" />
              <option value="Separate meter" />
              <option value="Paid directly by boarder" />
            </datalist>
            {errors.utilities && <div className="ui-field-error tw:block">{errors.utilities}</div>}
          </div>
        </section>

        </>}
        {(existing || step === 3) && <section className="ui-panel" id="property-photos" tabIndex={-1}>
          <div className="ui-panel-body property-pad">
            <div className="tw:flex tw:items-baseline tw:justify-between tw:gap-2">
              <h2 className="overview-title tw:mb-1">Photos</h2>
              <span className="text-xs tw:text-muted">
                {form.photos.length} / {MAX_PHOTOS}
              </span>
            </div>
            <p className="ui-small tw:text-muted tw:mb-4">Start with a bright cover photo. Show the entrance, rooms, bathroom and shared spaces. Photos are optional, up to 10 MB each.</p>
            <div className="listing-photos">
              {form.photos.map((src, position) => (
                <div key={`${position}-${src.slice(-24)}`}>
                  <div className="photo-tile">
                    <div className="ui-media">
                      <img src={src} alt={`Listing photo ${position + 1}`} />
                    </div>
                    {position === 0 && <span className="ui-tag ui-solid-dark tw:absolute tw:top-0 tw:start-0 tw:m-2">Cover</span>}
                    <div className="tile-actions">
                      {position > 0 && (
                        <button type="button" className="ui-button ui-button-small ui-button-light tw:px-2" onClick={() => makeCover(position)} aria-label={`Make photo ${position + 1} the cover`} title="Make cover">
                          <Star size={14} />
                        </button>
                      )}
                      <button type="button" className="ui-button ui-button-small ui-button-light tw:px-2 tw:text-danger" onClick={() => removePhoto(position)} aria-label={`Remove photo ${position + 1}`} title="Remove">
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {form.photos.length < MAX_PHOTOS && (
                <div>
                  <label className="photo-add ui-media tw:mb-0">
                    <span className="tw:grid tw:content-center justify-items-center tw:gap-1" style={{ placeItems: 'center' }}>
                      <ImagePlus size={24} aria-hidden="true" />
                      {processingPhotos ? 'Preparing photos…' : 'Add photos'}
                      <input type="file" accept="image/*" multiple disabled={processingPhotos || saving} onChange={handlePhotos} className="tw:sr-only" />
                    </span>
                  </label>
                </div>
              )}
            </div>
            {photoError && <div tabIndex={-1} role="alert" className="ui-field-error tw:block">{photoError}</div>}
          </div>
        </section>}
        {!existing && step === 3 && <ListingSummary form={form} pinMoved={pinMoved} onStep={goTo} />}

        <div className="ui-panel listing-actions" key={step}>
          {!existing && step > 0 ? (
            <button className="ui-button ui-button-secondary" type="button" disabled={saving || processingPhotos} onClick={() => goTo(step - 1)}>
              <ArrowLeft size={16} aria-hidden="true" /> Back
            </button>
          ) : (
            <Link to={backTo} className="ui-button ui-button-secondary">{!existing && draft.saved ? 'Finish later' : 'Cancel'}</Link>
          )}
          <button type="submit" className="ui-button ui-button-primary" disabled={saving || processingPhotos}>
            {saving && <LoaderCircle size={16} className="spin" aria-hidden="true" />}
            {saving ? 'Saving…' : resubmitting ? 'Save and resubmit' : existing ? 'Save changes' : step === 3 ? 'Submit for review' : 'Continue'}
            {!existing && step < 3 && <ArrowRight size={16} aria-hidden="true" />}
          </button>
        </div>
      </form>
      </div>
    </div>
  )
}

// Keyed by listing so switching between "add" and "edit" starts from a fresh form.
export default function ListingFormPage() {
  const { listingId } = useParams()
  const { myListings, myListingsReady, myListingsError, reloadMyListings } = useData()
  const existing = listingId ? myListings.find((listing) => listing.id === listingId) : null

  if (listingId && !existing) {
    if (!myListingsReady) return <PageSkeleton />
    if (myListingsError) return <ListingsError error={myListingsError} onRetry={reloadMyListings} />
    return (
      <StatusPage status={404} embedded
        heading="Listing not found"
        message="It may have been deleted, or it belongs to another landlord."
        action={
          <Link to="/landlord/listings" className="ui-button ui-button-primary">
            Back to my listings
          </Link>
        }
      />
    )
  }
  // The API refuses changes to a listing an admin removed; the demo follows the same rule.
  if (existing?.removed) {
    return (
      <EmptyState
        icon={Ban}
        title="This listing was removed"
        body={`An administrator removed ${existing.name}${existing.removedReason ? `: ${existing.removedReason}` : '.'} It can’t be edited. If you think this is a mistake, contact the RoomEase team.`}
        action={
          <Link to={`/landlord/listings/${existing.id}`} className="ui-button ui-button-primary">
            Back to the listing
          </Link>
        }
      />
    )
  }
  if (existing) return <ListingForm key={listingId} existing={existing} />
  return (
    <NewListing>
      {(source, reset) => <ListingForm key={source.generation ?? 0} source={source} onReset={reset} />}
    </NewListing>
  )
}
