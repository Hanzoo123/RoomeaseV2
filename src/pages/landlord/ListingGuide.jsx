import { useState } from 'react'
import { BedDouble, Eye, Camera, Check, ChevronRight, House, MapPin, Pencil, ScrollText } from 'lucide-react'
import { formatPeso, GENDER_POLICIES } from '../../data/mockData'
import { formatMoveInAmount, moveInTotal } from '../../data/moveInCosts'
import { freeSlotsOf, openBedsLabel, roomValues, summarizeRooms } from '../../data/rooms'

const steps = [
  ['Property', House],
  ['Rooms', BedDouble],
  ['Terms', ScrollText],
  ['Review', Camera],
]

export function ListingSteps({ step, onStep, disabled }) {
  return (
    <nav aria-label="Listing progress" className="listing-steps" tabIndex={-1}>
      {steps.map(([name, Icon], index) => (
        <button type="button" key={name} aria-current={step === index ? 'step' : undefined}
          disabled={disabled} onClick={() => onStep(index)}>
          <span>{step > index ? <Check size={17} /> : <Icon size={17} />}</span>
          <span><small>Step {index + 1}</small>{name}</span>
          {index < steps.length - 1 && <ChevronRight size={16} aria-hidden="true" />}
        </button>
      ))}
    </nav>
  )
}

export function ListingPreview({ form }) {
  const [expanded, setExpanded] = useState(false)
  const rooms = form.rooms.map(roomValues)
  const priced = rooms.filter(({ rent }) => rent >= 100 && rent <= 100000)
  const { price, priceMax, availableSlots } = summarizeRooms(priced)
  return (
    <div className="listing-preview">
      <button className="preview-toggle" type="button" aria-expanded={expanded} aria-controls="preview-card"
        onClick={() => setExpanded(!expanded)}>
        <Eye size={17} aria-hidden="true" /> {expanded ? 'Hide preview' : 'Preview listing'}
      </button>
      <aside id="preview-card" className="ui-panel" aria-label="Listing preview">
      {form.photos[0]
        ? <img src={form.photos[0]} alt="Cover preview" />
        : <div className="listing-placeholder"><House size={46} strokeWidth={1.2} /><span>Add a cover in Review</span></div>}
      <div className="property-pad">
        <div className="overview-date">Listing preview</div>
        <h2 className="overview-title">{form.name.trim() || 'Your boarding house'}</h2>
        <p><MapPin size={15} />{[form.address.trim(), form.area].filter(Boolean).join(', ')}</p>
        <div className="listing-rate">
          {priced.length
            ? <><strong>{formatPeso(price)}{priceMax !== price && ' – ' + formatPeso(priceMax)}</strong> / month</>
            : 'Set rent in Rooms'}
        </div>
        <span>{rooms.length} {rooms.length === 1 ? 'room' : 'rooms'}
          {priced.length === rooms.length && Number.isFinite(availableSlots) && ' · ' + openBedsLabel(availableSlots)}
        </span>
        {form.amenities.length > 0 && <p>{form.amenities.join(' · ')}</p>}
      </div>
      </aside>
    </div>
  )
}

export function ListingSummary({ form, pinMoved, onStep }) {
  const rooms = form.rooms.map(roomValues)
  const policy = (value) => value == null ? 'ask landlord' : value ? 'allowed' : 'not allowed'
  const bills = Object.entries(form.utilities)
  const stay = Number(form.minimumStayMonths)
  const edit = (index) => (
    <button type="button" className="listing-edit" onClick={() => onStep(index)}>
      <Pencil size={14} aria-hidden="true" />Edit {steps[index][0].toLowerCase()}
    </button>
  )
  return (
    <section className="ui-panel listing-summary property-pad">
      <h2 className="overview-title">Review your listing</h2>
      <p>Check the rent, open beds and rules before sending the listing for admin approval.</p>
      <div>
        <header><strong>{form.name}</strong>{edit(0)}</header>
        <p>{form.address}, {form.area}</p>
        {!pinMoved && <p className="listing-tip">The pin still marks the area center. Set the exact location in Property for accurate distances.</p>}
        {form.description && <p>{form.description}</p>}
      </div>
      <div>
        <header><strong>Rooms and pricing</strong>{edit(1)}</header>
        {rooms.map((room, index) => (
          <div key={form.rooms[index].key} className="listing-room-summary">
            <div>{room.name} · {room.type}<p>{room.isOpen ? openBedsLabel(freeSlotsOf(room)) : 'Closed'}</p></div>
            <div>{formatPeso(room.rent)} / month<p>Move-in · {formatMoveInAmount(moveInTotal(room))}</p></div>
          </div>
        ))}
      </div>
      <div>
        <header><strong>Terms and bills</strong>{edit(2)}</header>
        <p>{GENDER_POLICIES[form.genderPolicy]} · {stay ? stay + (stay === 1 ? ' month' : ' months') + ' minimum' : 'No minimum stay'} · {form.curfew ? 'Curfew ' + form.curfew : 'No curfew'}</p>
        <p>Visitors {policy(form.visitorsAllowed)} · Cooking {policy(form.cookingAllowed)} · Pets {policy(form.petsAllowed)}</p>
        <p>{form.amenities.join(' · ')}</p>
        <p>Payment · {form.paymentMethods.join(', ') || 'Ask landlord'}</p>
        {form.houseRulesText.trim() && <p className="listing-rules">{form.houseRulesText}</p>}
        {bills.length ? bills.map(([name, billing]) => <p key={name}>{name} · {billing.trim() || 'Included in rent'}</p>) : <p>Utilities · Ask landlord</p>}
      </div>
    </section>
  )
}
