import { Link } from 'react-router-dom'
import { ArrowRight, CalendarCheck, ChartColumn, CircleCheck, ListChecks, MessageCircle, Quote, Scale, Search, ShieldCheck, Star } from 'lucide-react'
import { ROOM_TYPE_INFO, ROOM_TYPES } from '../../data/mockData'
import { ArrowLink, Dots, Eyebrow, PillLink, photo } from './SiteParts'

// Sections shared by the home, services and about pages.

// The first three are the ones the home page shows.
const SERVICES = [
  { icon: Search, title: 'Search & map', body: 'Filter by area, budget, room type and amenities, then see every house on a map with prices.', to: '/rooms', cta: 'Find a room' },
  { icon: Scale, title: 'Compare & ask', body: 'Put up to three rooms side by side, then message the landlord about curfews, bills or visits.', to: '/rooms', cta: 'Start comparing' },
  { icon: CalendarCheck, title: 'Reserve online', body: 'Send a request with your move-in date and get notified the moment the landlord answers.', to: '/signup', cta: 'Create an account' },
  { icon: Star, title: 'Verified reviews', body: 'Only boarders who actually stayed can rate a place, so ratings reflect real experiences.', to: '/rooms', cta: 'Read reviews' },
  { icon: MessageCircle, title: 'Chat with landlords', body: 'Ask about curfews, bills or visits without sharing your number until you are ready.', to: '/rooms', cta: 'Browse houses' },
  { icon: ChartColumn, title: 'Landlord dashboard', body: 'Landlords track availability, requests, reviews and listing views in one place.', to: '/signup', state: { role: 'landlord' }, cta: 'List your property' },
]

export function ServiceCards({ count = 3 }) {
  return (
    <div className="row g-4 reveal-stagger">
      {SERVICES.slice(0, count).map(({ icon: Icon, title, body, to, state, cta }, index) => (
        <div key={title} className="col-md-6 col-lg-4">
          <article className={`service-card ${index === 0 ? 'is-dark' : ''}`}>
            <Icon size={46} strokeWidth={1.75} aria-hidden="true" />
            <h3>{title}</h3>
            <p>{body}</p>
            <PillLink to={to} state={state} arrow small>
              {cta}
            </PillLink>
          </article>
        </div>
      ))}
    </div>
  )
}

export function WhyChoose() {
  const checks = ['Free for boarders', 'Listings checked by an admin', 'Reviews only from approved stays', 'Chat with landlords before you visit']
  return (
    <section className="s-dark s-pad position-relative">
      <Dots style={{ top: '2.5rem', left: '44%', ['--site-dot']: 'rgba(255,255,255,.22)' }} />
      <div className="container">
        <div className="row gy-5 gx-lg-5 align-items-center">
          <div className="col-lg-7 reveal">
            <Eyebrow>Why choose RoomEase</Eyebrow>
            <h2 className="s-title" style={{ maxWidth: '36rem' }}>
              Boarding houses checked before you ever see them.
            </h2>
            <div className="row g-4 align-items-center mt-3">
              <div className="col-md-6">
                <div className="frame why-photo">
                  <img src={photo('room-types/dormitory')} alt="" loading="lazy" />
                </div>
              </div>
              <div className="col-md-6">
                <ul className="why-list">
                  <li>
                    <ShieldCheck size={30} aria-hidden="true" />
                    <div>
                      <h3>Reviewed first</h3>
                      <p>An admin approves every listing</p>
                    </div>
                  </li>
                  <li>
                    <ListChecks size={30} aria-hidden="true" />
                    <div>
                      <h3>Rent and rules up front</h3>
                      <p>Bills, curfew and open slots</p>
                    </div>
                  </li>
                  <li>
                    <MessageCircle size={30} aria-hidden="true" />
                    <div>
                      <h3>Ask the landlord</h3>
                      <p>Message before you visit</p>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <div className="col-lg-5 reveal">
            <div className="why-card">
              <Quote size={40} fill="currentColor" aria-hidden="true" />
              <p className="why-quote">“Every review comes from a boarder with an approved stay.”</p>
              <p className="lede-muted">Searching, saving rooms, messaging and sending reservation requests are all free. RoomEase takes no fee and no payment, the landlord decides.</p>
              <ul className="why-checks">
                {checks.map((item) => (
                  <li key={item}>
                    <CircleCheck size={22} fill="#fff" stroke="var(--site-dark-2)" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function CtaCard({ image = photo('pages/about-story-2'), title = 'Find the boarding house that fits your life', body = 'Create a free account in under a minute, or list your own boarding house for boarders to find.' }) {
  return (
    <section className="s-pad position-relative">
      <div className="container">
        <div className="cta-card reveal">
          <img src={image} alt="" loading="lazy" />
          <span className="g-shade" />
          <Dots style={{ top: '2rem', left: '2rem', ['--site-dot']: 'rgba(255,255,255,.3)' }} />
          <div className="cta-body">
            <h2>{title}</h2>
            <p>{body}</p>
            <div className="d-flex flex-wrap justify-content-center gap-3">
              <PillLink to="/signup">Get started</PillLink>
              <PillLink to="/signup" state={{ role: 'landlord' }} variant="ghost">
                List your property
              </PillLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// Collage of the five room types (each opens Find Place to Stay filtered to it).
export function Gallery({ listings, ready }) {
  const countOf = (type) => listings.filter((listing) => (listing.roomTypes ?? [listing.roomType]).includes(type)).length
  const tile = (type, className) => {
    const count = countOf(type)
    return (
      <Link key={type} to={`/rooms?roomType=${encodeURIComponent(type)}`} className={`g-tile ${className}`}>
        <img src={photo(ROOM_TYPE_INFO[type].photo.replace(/^images\//, '').replace(/\.webp$/, ''))} alt="" loading="lazy" />
        <span className="g-label">
          <strong>{type}</strong>
          <span>{!ready ? '…' : count ? `${count} ${count === 1 ? 'house' : 'houses'}` : 'None listed yet'}</span>
        </span>
      </Link>
    )
  }
  return (
    <section id="room-types" className="s-pad position-relative">
      <Dots style={{ top: '4rem', left: '56%' }} />
      <div className="container">
        <div className="text-center mb-5 reveal">
          <Eyebrow>By room type</Eyebrow>
          <h2 className="s-title">Pick the kind of room you want</h2>
        </div>
        <div className="gallery-grid reveal-stagger">
          <Link to="/rooms" className="g-tile g-big">
            <img src={photo('pages/about-header')} alt="" loading="lazy" />
            <span className="g-shade" />
            <span className="g-big-text">
              <span className="display-font">Rooms for every budget</span>
              <span>From a room of your own to a bed in a shared dorm.</span>
            </span>
            <span className="g-go" aria-hidden="true">
              <ArrowRight size={26} />
            </span>
          </Link>
          {tile(ROOM_TYPES[0], 'g-s1')}
          {tile(ROOM_TYPES[1], 'g-s2')}
          {tile(ROOM_TYPES[2], 'g-b1')}
          {tile(ROOM_TYPES[3], 'g-b2')}
          {tile(ROOM_TYPES[4], 'g-b3')}
        </div>
        <p className="text-center mt-5 mb-0 d-flex flex-wrap justify-content-center align-items-center gap-3 reveal">
          <span className="eyebrow m-0" style={{ color: 'var(--ink)' }}>
            Looking for something else
          </span>
          <ArrowLink to="/rooms">See all rooms</ArrowLink>
        </p>
      </div>
    </section>
  )
}
