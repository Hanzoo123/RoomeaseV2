import React, { useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Bell, Check, ChevronDown, ChevronRight, Heart, MapPin, Menu, Star, Sunrise, X } from 'lucide-react'
import bay from '../../public/images/home/baybay.webp'
import house from '../../public/images/pages/home-day-night.webp'
import stay from '../../public/images/pages/rooms-day-night.webp'
import queen from '../../public/images/home/private-room.webp'
import twin from '../../public/images/home/double-sharing.webp'
import single from '../../public/images/home/single-room.webp'
import bunk from '../../public/images/home/bed-spacer.webp'
import './atelier.css'

const homes = [
  { name: 'Casa Palma', area: 'Poblacion', image: queen, owner: 'Lucia Ramos', rent: '3,500', room: 'Private', rating: '4.9' },
  { name: 'Haven House', area: 'Near VSU', image: twin, owner: 'Alvin Tan', rent: '2,800', room: 'Twin', rating: '4.8' },
  { name: 'The Garden Rooms', area: 'Near VSU', image: single, owner: 'Clara Lim', rent: '3,200', room: 'Single', rating: '4.9' },
  { name: 'Luna Residences', area: 'Poblacion', image: bunk, owner: 'Joel Cruz', rent: '1,900', room: 'Shared', rating: '4.7' },
]
const properties = [
  { name: 'Sunrise House', area: 'Poblacion', image: single, taken: 12, beds: 14 },
  { name: 'City View Lodge', area: 'Near VSU', image: queen, taken: 8, beds: 10 },
  { name: 'Seaside Suites', area: 'Poblacion', image: twin, taken: 6, beds: 6 },
]
const requests = [
  ['Bea Lim', 0, '03', 'Dec 18', '3,500'],
  ['Luis Tan', 1, '12', 'Dec 22', '3,200'],
  ['Maria Cruz', 0, '07', 'Jan 2', '2,800'],
  ['Arlo Reyes', 1, '09', 'Jan 5', '3,200'],
]
const inbox = [
  ['Paolo Cruz', '9:20 AM', 'Updating my listing', 'How do I add new photos to a published boarding house?'],
  ['Sofia Lim', '8:45 AM', 'Reservation status', 'My move-in date has changed. Can I update my request?'],
  ['Marco Dy', 'Yesterday', 'Room availability', 'Is it possible to see only rooms with two free beds?'],
]
const profile = {
  admin: { person: 'Alex Reyes', navigation: ['Listings', 'Accounts', 'Inbox', 'Reports'], photo: bay, heading: 'Good morning', action: 'Review listings', caption: 'Baybay City, Leyte' },
  boarder: { person: 'Mia Santos', navigation: ['Explore', 'Saved', 'Reservations', 'Messages'], photo: stay, heading: 'Welcome back', action: 'Explore rooms', caption: 'Sunrise House, Poblacion' },
  landlord: { person: 'Nico Cruz', navigation: ['Properties', 'Reservations', 'Messages', 'Analytics'], photo: house, heading: 'Good morning', action: 'View requests', caption: 'Sunrise House, Poblacion' },
}
const series = [
  'M0 26L9 22L18 24L27 12L36 18L45 9L54 10L63 4L72 11L81 7',
  'M0 27L9 23L18 24L27 17L36 18L45 10L54 13L63 7L72 10L81 2',
  'M0 26L9 24L18 22L27 23L36 15L45 17L54 8L63 10L72 4L81 3',
  'M0 22L9 15L18 19L27 12L36 16L45 5L54 12L63 9L72 14L81 7',
]
function Stats({ metrics, navigate }) {
  return <section className="at-stats" aria-label="Key figures">
    {metrics.map(([label, value, hint, target], i) => <button key={label} onClick={() => navigate(target)}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
      <svg viewBox="0 0 83 36" aria-hidden="true">
        <defs><linearGradient id={'atChart'+i} x1="0" y1="0" x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".22"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
        <path d={series[i] + 'V36H0Z'} fill={'url(#atChart'+i+')'}/>
        <path d={series[i]} stroke="currentColor" fill="none" strokeWidth="2" strokeLinejoin="round"/>
      </svg>
    </button>)}
  </section>
}

function initials(name) {
  return name.split(' ').map(part => part[0]).join('')
}

function Queue({ admin, rows, expanded, expand, decisions, decide, open }) {
  const [filter, setFilter] = useState('All')
  const filters = admin ? ['All', 'Overdue', 'Flagged'] : ['All', 'December', 'January']
  const visible = rows.filter(row => filter === 'All' || row.tag === filter || row.meta.includes(filter.slice(0, 3)))
  return <section className="at-panel">
    <header>
      <h2>{admin ? 'Listing reviews' : 'Reservation requests'}</h2>
      <div className="at-pills">{filters.map(option => <button key={option} aria-pressed={filter === option} onClick={() => setFilter(option)}>{option}</button>)}</div>
    </header>
    {!visible.length && <p className="at-empty">No {filter.toLowerCase()} items waiting. <button onClick={() => setFilter('All')}>Show all</button></p>}
    {visible.map(({ id, title, image, meta, time, tag, detail }) => <article key={id}>
      <button className="at-row" aria-expanded={expanded === id} onClick={() => expand(expanded === id ? null : id)}>
        {image ? <img src={image} alt=""/> : <span className="at-initials">{initials(title)}</span>}
        <span className="at-copy"><b>{title}</b><small>{meta}</small></span>
        <span className="at-time">{time}</span>
        <span className={'at-label ' + (decisions[id] ? 'done' : tag.toLowerCase())}>{decisions[id] || tag}</span>
        <ChevronRight size={16}/>
      </button>
      {expanded === id && <div className="at-expanded">
        <p>{decisions[id] ? 'Decision saved in this preview.' : detail[0]}</p>
        <button onClick={() => open(title, detail, image)}>Details <ArrowUpRight size={14}/></button>
        {decisions[id] ? <button className="at-dark" onClick={() => decide(id, null)}>Undo</button> :
          <button className="at-dark" onClick={() => decide(id, 'Approved')}><Check size={14}/> Approve</button>}
      </div>}
    </article>)}
  </section>
}

function Boarder({ saved, toggle, open }) {
  const [area, setArea] = useState('All rooms')
  const results = homes.filter(home => area === 'All rooms' || area === home.area || (area === 'Saved' && saved.includes(home.name)))
  return <section className="at-discover">
    <header><h2>Rooms in Baybay</h2>
      <div className="at-pills">{['All rooms', 'Near VSU', 'Poblacion', 'Saved'].map(label => <button key={label} aria-pressed={area === label} onClick={() => setArea(label)}>{label}</button>)}</div>
    </header>
    <div className="at-grid">
      {!results.length && <p className="at-empty">Tap the heart on a room to save it here. <button onClick={() => setArea('All rooms')}>Explore rooms</button></p>}
      {results.map(home => <article key={home.name}>
        <button className="at-room" onClick={() => open(home.name, [home.area + ' · Baybay City', 'Room type|' + home.room, 'Rent|₱' + home.rent + ' / month', 'Landlord|' + home.owner, 'Available|1 bed'], home.image)}>
          <span className="at-photo"><img alt="" src={home.image}/></span>
          <span><b>{home.name}</b><small><Star fill="currentColor" size={13}/>{home.rating}</small></span>
          <span>{home.room} room · {home.area}</span>
          <span><strong>₱{home.rent}</strong> / month <ArrowUpRight size={17}/></span>
        </button>
        <button className="at-save" aria-label={'Save ' + home.name} aria-pressed={saved.includes(home.name)} onClick={() => toggle(home.name)}><Heart size={18}/></button>
      </article>)}
    </div>
  </section>
}

export default function Atelier({ role, open }) {
  const [menu, setMenu] = useState(false)
  const [expanded, expand] = useState(null)
  const [decisions, setDecisions] = useState({})
  const [saved, setSaved] = useState([homes[0].name, homes[2].name])
  const queue = useRef(null)
  const side = useRef(null)
  const admin = role === 'admin'
  const boarder = role === 'boarder'
  const { person, navigation, photo, heading, action, caption } = profile[role]
  const houses = properties.map((property, index) => ({
    ...property,
    taken: property.taken + requests.filter((request, id) => decisions[id] && request[1] === index).length,
  }))
  const rows = admin ? homes.map((home, id) => ({
    id, title: home.name, meta: home.area + ' · ' + home.owner, image: home.image,
    time: ['3 days ago', '1 day ago', '5 hrs ago', '2 hrs ago'][id],
    tag: ['Overdue', 'Flagged', 'New', 'New'][id],
    detail: [id === 1 ? 'The map pin needs a manual check against the street address.' : 'Photos, address, rent and utilities are on file.', 'Owner|' + home.owner, 'Area|' + home.area, 'Room|' + home.room, 'Rent|₱' + home.rent + ' / month'],
  })) : requests.map(([title, houseIndex, room, date, rent], id) => ({
    id, title, meta: houses[houseIndex].name + ' · ' + date, time: ['1 day ago', '8 hrs ago', '2 hrs ago', '1 hr ago'][id],
    tag: id === 0 ? 'Waiting' : 'New',
    detail: ['Room ' + room + ' · ₱' + rent + ' per month', 'House|' + houses[houseIndex].name, 'Move-in|' + date, 'Beds requested|1'],
  }))
  const pending = rows.filter(row => !decisions[row.id])
  const count = pending.length
  const metrics = admin ? [
    ['Pending reviews', count, decisions[0] ? 'None overdue' : '1 overdue', 'Listings'],
    ['Live listings', 128 + rows.length - count, '+' + (12 + rows.length - count) + ' this month', 'Reports'],
    ['Members', '2,486', '164 landlords', 'Accounts'],
    ['Unread messages', inbox.length, '2 received today', 'Inbox'],
  ] : [
    ['Pending requests', count, 'Across 3 houses', 'Reservations'],
    ['Occupancy', Math.round((30 - count) / 30 * 100) + '%', (30 - count) + ' of 30 beds', 'Properties'],
    ['Typical reply', '4h', 'Last 30 days', 'Analytics'],
    ['Approval rate', Math.round((22 + rows.length - count) / (25 + rows.length - count) * 100) + '%', 'Answered requests', 'Analytics'],
  ]
  const summary = boarder ? 'Your room at Sunrise House is approved. Move in on December 21.' :
    !count ? 'All caught up. There’s nothing left to review.' :
    admin ? count + (count === 1 ? ' listing needs' : ' listings need') + ' your review.' + (decisions[0] ? '' : ' One has waited over two days.') :
    count + (count === 1 ? ' reservation needs' : ' reservations need') + ' a reply. You have ' + count + (count === 1 ? ' open bed.' : ' open beds.')
  const navigate = label => {
    setMenu(false)
    if (label === 'Overview') return window.scrollTo(0, 0)
    if (label === 'Listings' || label === 'Explore' || (label === 'Reservations' && !boarder)) return queue.current.scrollIntoView({ block: 'start' })
    if (label === 'Properties' || label === 'Inbox') return side.current.scrollIntoView({ block: 'start' })
    const details = {
      Accounts: ['Boarders|2,322', 'Landlords|164', 'Total members|2,486'],
      Reports: ['December 2026', 'Live listings|' + (128 + rows.length - count), 'Pending reviews|' + count, 'Overdue|' + (decisions[0] ? 0 : 1)],
      Analytics: ['Occupancy|' + (30 - count) + ' of 30 beds', 'Typical reply|4 hours', 'Pending requests|' + count, 'Approved requests|' + (22 + rows.length - count)],
      Saved: saved.length ? homes.filter(h => saved.includes(h.name)).map(h => h.name + '|₱' + h.rent + ' / month') : ['Tap a heart in Explore to save a room.'],
      Reservations: ['Sunrise House · Room 03', 'Status|Approved', 'Move-in|December 21', 'Monthly rent|₱3,500', 'Landlord|Nico Cruz'],
      Messages: boarder ? ['Nico Cruz · 9:35 AM', 'I’ll meet you at the front gate at 10 AM on December 21.'] : ['Bea Lim · 9:15 AM', 'Can I bring my own desk when I move in?'],
      Notifications: [summary, admin ? 'Paolo Cruz sent a question about listing photos.' : boarder ? 'New message from Nico Cruz.' : 'New question from Bea Lim.'],
      Profile: [person, 'Role|' + role[0].toUpperCase() + role.slice(1), 'City|Baybay City'],
    }
    open(label, details[label], label === 'Reservations' ? single : undefined)
  }
  return <div className={'atelier at-' + role} onKeyDown={event => { if (event.key === 'Escape') setMenu(false) }}>
    <div className="at-wrap">
      <div className="at-mast">
        <button className="at-logo" onClick={() => navigate('Overview')}>
          <svg viewBox="0 0 36 40" width="33" height="37" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
            <path d="M3 37V18a15 15 0 0 1 30 0v19H3ZM9 37V18a9 9 0 0 1 18 0v19M16 37V21l11-4"/>
            <circle cx="21" cy="28" r="1.4" fill="currentColor" stroke="none"/>
          </svg>RoomEase
        </button>
        <nav className={menu ? 'visible' : ''} aria-label="Dashboard">
          {['Overview', ...navigation].map(item => <button key={item} aria-current={item === 'Overview' ? 'page' : undefined} onClick={() => navigate(item)}>{item}</button>)}
        </nav>
        <button className="at-bell" aria-label="Notifications" onClick={() => navigate('Notifications')}><Bell size={20}/></button>
        <button className="at-profile" aria-label="Profile" onClick={() => navigate('Profile')}><span>{initials(person)}</span><ChevronDown size={15}/></button>
        <button className="at-menu" aria-expanded={menu} aria-label="Dashboard menu" onClick={() => setMenu(!menu)}>{menu ? <X size={21}/> : <Menu size={21}/>}</button>
      </div>
      <section className="at-hero">
        <div className="at-art" style={{ backgroundImage: 'url("' + photo + '")' }}/>
        <div className="at-greeting">
          <span><Sunrise size={21}/> Tuesday, December 15</span>
          <h1>{heading}, {person.split(' ')[0]}.</h1>
          <p>{summary}</p>
          <button onClick={() => navigate(boarder ? 'Explore' : admin ? 'Listings' : 'Reservations')}>{action} <ArrowDown size={16}/></button>
        </div>
        <small><MapPin size={14}/>{caption}</small>
      </section>
      {boarder ? <button className="at-reservation" onClick={() => navigate('Reservations')}>
        <span className="at-date">DEC<b>21</b></span>
        <span className="at-copy"><small>Upcoming move-in</small><b>Sunrise House</b></span>
        <span>Room 03 · Single room</span>
        <span>₱3,500 / month</span>
        <span className="at-label done"><Check size={14}/> Approved</span>
        <ArrowUpRight size={20}/>
      </button> : <Stats metrics={metrics} navigate={navigate}/>}
      <div className="at-content" ref={queue}>
        {boarder ? <Boarder saved={saved} toggle={name => setSaved(saved.includes(name) ? saved.filter(item => item !== name) : [...saved, name])} open={open}/> : <>
          <Queue admin={admin} rows={rows} expanded={expanded} expand={expand} decisions={decisions} decide={(id, value) => setDecisions({...decisions, [id]:value})} open={open}/>
          <section className="at-panel at-side" ref={side}>
            <header><h2>{admin ? 'Inbox' : 'Properties'}</h2><span>{admin ? '3 unread' : '3 live'}</span></header>
            {admin ? inbox.map(([sender, time, subject, message]) => <button className="at-row" key={sender} onClick={() => open(subject, [sender + ' · ' + time, message])}>
              <span className="at-initials">{initials(sender)}</span><span className="at-copy"><b>{sender}</b><small>{subject}</small></span><span className="at-time">{time}</span>
            </button>) : houses.map(h => <button className="at-row" key={h.name} onClick={() => open(h.name, [h.area, 'Beds occupied|' + h.taken + ' of ' + h.beds, 'Available|' + (h.beds - h.taken)], h.image)}>
              <img alt="" src={h.image}/><span className="at-copy"><b>{h.name}</b><small>{h.taken} / {h.beds} beds occupied</small></span><ChevronRight size={15}/>
            </button>)}
            <button className="at-link" onClick={() => open(admin ? 'All messages' : 'Bed availability', admin ? inbox.map(([sender,,subject]) => sender + '|' + subject) : houses.map(h => h.name + '|' + (h.beds - h.taken) + ' free'))}>{admin ? 'All messages' : 'View availability'} <ArrowRight size={15}/></button>
          </section>
        </>}
      </div>
    </div>
  </div>
}
