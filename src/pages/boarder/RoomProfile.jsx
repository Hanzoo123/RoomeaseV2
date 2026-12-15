import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, BedDouble, CalendarRange, CircleCheck, CircleHelp, ClipboardList, DoorOpen, House, MapPin, MessageCircle, ReceiptText, Users, Wallet } from 'lucide-react'
import { useSitePaths } from '../../context/SitePaths'
import { formatDateTime, formatPeso } from '../../data/mockData'
import { freeSlotsOf } from '../../data/rooms'
import { formatMoveInAmount, MOVE_IN_COST_FIELDS, moveInTotal } from '../../data/moveInCosts'
import LivingHere, { IncludedUtilities } from '../../components/listings/LivingHere'
import PhotoGallery from '../../components/listings/PhotoGallery'
import { FeatureList } from '../../components/listings/RoomCard'
import { ListingFacts, ListingHeader, SectionNav } from './ListingParts'
import useListingScroll from './useListingScroll'

const SECTIONS = [
  { id: 'overview', label: 'Overview', icon: House },
  { id: 'costs', label: 'Costs', icon: Wallet },
  { id: 'stay-terms', label: 'House rules', icon: ClipboardList },
  { id: 'property', label: 'Location', icon: MapPin },
]

function Costs({ room, listing, onAsk }) {
  const total = moveInTotal(room)
  const missing = MOVE_IN_COST_FIELDS.filter(({ key }) => room.moveInCosts?.[key] == null)
  return (
    <section className="room-details-section" id="costs">
      <h2 className="ui-title-5"><ReceiptText aria-hidden="true" />Move-in costs</h2>
      {missing.length === MOVE_IN_COST_FIELDS.length ? (
        <p className="ui-small tw:text-muted tw:mb-0">The landlord hasn’t listed advance rent, the deposit or required fees for this room.</p>
      ) : (
        <dl className="cost-lines">
          {MOVE_IN_COST_FIELDS.map(({ key, label }) => (
            <div key={key}><dt>{label}</dt><dd>{formatMoveInAmount(room.moveInCosts?.[key])}</dd></div>
          ))}
          <div><dt>Due at move-in</dt><dd>{formatMoveInAmount(total)}</dd></div>
        </dl>
      )}
      {missing.length > 0 && (
        <button type="button" className="ask-costs" onClick={() => onAsk(`Hi, could you confirm the total move-in cost for ${room.name} at ${listing.name}? I’d like to check these charges: ${missing.map(({ label }) => label.toLowerCase()).join(', ')}.`)}>
          <MessageCircle size={17} aria-hidden="true" />Ask about missing charges
        </button>
      )}
      <h3 className="ui-title-6 tw:mt-6 tw:mb-4">Utilities and bills</h3>
      <IncludedUtilities listing={listing} tiles />
    </section>
  )
}

export default function RoomProfile({ listing, room, onAsk, children }) {
  const { state } = useLocation()
  const paths = useSitePaths()
  const path = paths.room(listing.id)
  const { rootRef, currentSection } = useListingScroll(room.id, SECTIONS)
  const open = freeSlotsOf(room)
  const months = listing.minimumStayMonths
  const occupancy = room.capacity === 1
    ? open ? 'Single occupancy · Available' : 'Single occupancy · Full'
    : `${room.slotsTaken} of ${room.capacity} beds occupied`
  const facts = [
    { icon: Wallet, label: 'Monthly rent', value: formatPeso(room.rent) },
    { icon: Users, label: 'Capacity', value: `${room.capacity} ${room.capacity === 1 ? 'bed' : 'beds'}` },
    { icon: BedDouble, label: 'Open beds', value: open },
    { icon: CalendarRange, label: 'Min. stay', value: months ? `${months} ${months === 1 ? 'month' : 'months'}` : 'No minimum' },
  ]
  const otherRooms = { pathname: path, search: state?.houseSearch, hash: '#rooms' }
  return (
    <div ref={rootRef} className="room-details room-profile">
      <ListingHeader listing={listing} room={room} />
      {(room.photos?.length > 0 || !paths.isPublic) && (
        <PhotoGallery key={room.id} listing={{ ...listing, name: room.name, photos: room.photos, photo: null }}
          layout="wide" sampleType={paths.isPublic ? null : room.type} />
      )}
      <SectionNav sections={SECTIONS} current={currentSection} />
      <div className="room-details-grid">
        <div className="room-details-overview" id="overview">
          <ListingFacts facts={facts} />
          <section className="room-details-section">
            <h2 className="ui-title-5"><DoorOpen aria-hidden="true" />About this room</h2>
            {room.description && <p className="room-note">{room.description}</p>}
            <div className="bed-availability">
              <strong>{room.isOpen ? occupancy : 'The landlord has paused requests'}</strong>
              {room.isOpen && room.capacity <= 12 && (
                <div aria-hidden="true">{Array.from({ length: room.capacity }, (_, index) =>
                  <BedDouble key={index} size={22} data-open={index < open} />)}</div>
              )}
            </div>
            {room.availabilityConfirmedAt && <p className="ui-small tw:text-muted tw:mt-2"><CircleCheck size={16} aria-hidden="true" /> Availability checked {formatDateTime(room.availabilityConfirmedAt)}</p>}
            {!room.photos?.length && (
              <button type="button" className="ask-costs" onClick={() => onAsk(`Hi, could you share current photos of ${room.name} at ${listing.name}?`)}>
                <CircleHelp size={17} aria-hidden="true" />Ask for room photos
              </button>
            )}
            {listing.amenities.length > 0 && <><h3 className="ui-title-6 tw:mt-6 tw:mb-4">Property amenities</h3><FeatureList features={listing.amenities} className="ui-small" iconSize={18} /></>}
          </section>
        </div>
        {children}
        <div className="room-details-sections">
          <Costs listing={listing} room={room} onAsk={onAsk} />
          <LivingHere listing={listing} title="Stay terms and house rules" id="stay-terms" showUtilities={false} plain />
          <section className="room-details-section" id="property">
            <h2 className="ui-title-5"><House aria-hidden="true" />{listing.name}</h2>
            <p><MapPin size={17} aria-hidden="true" /> {[listing.address, listing.area, listing.city].filter(Boolean).join(', ')}</p>
            <div className="tw:flex tw:flex-wrap tw:gap-2">
              <Link state={state} className="ui-button ui-button-secondary ui-button-small" to={{ pathname: path, search: state?.houseSearch, hash: '#location' }}>View map</Link>
              <Link viewTransition state={state} className="ui-button ui-button-outline ui-button-small" to={otherRooms}>See other rooms <ArrowRight size={16} /></Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
