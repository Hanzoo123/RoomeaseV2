import { useState, useRef, useEffect } from 'react'
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  BedDouble,
  Bell,
  Box,
  Building2,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleDollarSign,
  Compass,
  Heart,
  House,
  Image,
  Layers,
  LayoutGrid,
  MapPin,
  Maximize2,
  MessageCircle,
  Plus,
  Star,
  Users,
  Wallet,
  Wifi,
  X,
  Zap,
} from 'lucide-react'
import studio from './assets/studio0.webp'
import twin from './assets/studio1.webp'
import loft from './assets/studio2.webp'
import floor from './assets/floor.webp'
import shore from '../../public/images/room-types/single-room.webp'
import grove from '../../public/images/home/double-sharing.webp'
import terrace from '../../public/images/home/private-room.webp'
import './lucent.css'

const choices = [
  {
    name: 'Solana House',
    area: 'Poblacion',
    type: 'Private',
    rating: '4.9',
    rent: 3800,
    bills: 350,
    net: 150,
    image: shore,
    model: studio,
    host: 'Nico Cruz',
    size: 21,
  },
  {
    name: 'The Grove',
    area: 'Near VSU',
    type: 'Twin',
    rating: '4.8',
    rent: 2900,
    bills: 300,
    net: 0,
    image: grove,
    model: twin,
    host: 'Luz Dizon',
    size: 21,
  },
  {
    name: 'Terra Studios',
    area: 'San Isidro',
    type: 'Studio',
    rating: '4.9',
    rent: 4100,
    bills: 400,
    net: 200,
    image: terrace,
    model: loft,
    host: 'Ada Rivera',
    size: 21,
  },
]
const rooms = [
  { no: 201, x: 40.3, y: 28.6, rate: 3800, beds: 1, people: [], request: 'Mia Santos', move: 'Dec 21' },
  { no: 202, x: 74, y: 41.2, rate: 2600, beds: 2, people: ['Ava Reyes', 'Trina Cruz'] },
  { no: 203, x: 26, y: 60.1, rate: 2600, beds: 2, people: ['Luis Garcia'] },
  { no: 204, x: 59.7, y: 72.6, rate: 3800, beds: 1, people: ['Ana Uy'] },
]
const cash = (n) => '₱' + n.toLocaleString('en-US')
const status = (r) => (r.request ? 'Pending' : r.people.length === r.beds ? 'Full' : 'Available')
const months = ['December 17', 'December 18', 'December 19']
function Logo() {
  return (
    <span className="lu-logo">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path d="M2 13L19 3Q20 2.5 21 3L38 13L20 24Z" fill="#789aff" />
        <path d="M2 13L20 24V38L2 27Z" fill="#2446ee" />
        <path d="M20 24L38 13V27L20 38Z" fill="#4970ff" />
        <path d="M10 13L20 7L30 13L20 19Z" fill="white" />
        <path d="M9 31V23L14 26V34" fill="white" />
      </svg>
      RoomEase
    </span>
  )
}

function Tour({ pick, booked, save, close }) {
  const [day, chooseDay] = useState(booked?.day || months[0])
  const [time, chooseTime] = useState(booked?.time || '10 AM')
  const [sent, setSent] = useState(!!booked)
  return (
    <div className="lu-tour">
      <img src={pick.image} alt="" />
      <div>
        <small>
          {pick.name} · {pick.area}
        </small>
        <h2>{sent ? 'Viewing requested' : 'Request a viewing'}</h2>
        {sent ? (
          <>
            <p>
              {day} at {time} · Waiting for {pick.host} to confirm.
            </p>
            <button className="lu-main" onClick={() => setSent(false)}>
              Change time
            </button>
            <button
              className="lu-cancel"
              onClick={() => {
                save(null)
                close()
              }}
            >
              Cancel request
            </button>
          </>
        ) : (
          <>
            <p>Select a time to meet {pick.host}. This demo keeps your request on this screen.</p>
            <h3>Day</h3>
            <div>
              {months.map((d) => (
                <button key={d} aria-pressed={day === d} onClick={() => chooseDay(d)}>
                  {d.replace('December', 'Dec')}
                </button>
              ))}
            </div>
            <h3>Time</h3>
            <div>
              {['10 AM', '1 PM', '4 PM'].map((t) => (
                <button key={t} aria-pressed={time === t} onClick={() => chooseTime(t)}>
                  {t}
                </button>
              ))}
            </div>
            <button
              className="lu-main"
              onClick={() => {
                save({ day, time })
                setSent(true)
              }}
            >
              Confirm request <ArrowRight size={16} />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function Canvas({ boarder, pick, index, choose, units, enlarge, open }) {
  const [photo, setPhoto] = useState(false)
  const options = [
    [
      27.2,
      43.8,
      'Study nook',
      'A desk and chair by the window. Wi-Fi is ' +
        (pick.net ? cash(pick.net) + ' per month.' : 'included in rent.'),
    ],
    [
      62.2,
      53.1,
      'Sleeping area',
      pick.type === 'Twin'
        ? 'Two single beds. Rent and estimated costs are per person.'
        : 'One double bed in a private space.',
    ],
    [43.8, 23.8, 'Wardrobe', 'Full-height storage for clothes, shoes and luggage.'],
  ]
  return (
    <section className={'lu-canvas' + (photo ? ' lu-photo' : '') + (boarder ? '' : ' lu-floor')}>
      <div className="lu-tools">
        {boarder ? (
          <div className="lu-mode">
            {[Box, Image].map((Icon, i) => (
              <button key={i} aria-pressed={photo === !!i} onClick={() => setPhoto(!!i)}>
                <Icon />
                {i ? 'Photo' : '3D'}
              </button>
            ))}
          </div>
        ) : (
          <span className="lu-level">
            <Layers /> Floor 2
          </span>
        )}
        <button
          className="lu-expand"
          aria-label="Expand view"
          onClick={() => enlarge(boarder ? (photo ? pick.image : pick.model) : floor)}
        >
          <Maximize2 />
        </button>
      </div>
      {photo ? (
        <img className="lu-scene" src={pick.image} alt={pick.name} />
      ) : (
        <div className="lu-graphic">
          <img
            key={boarder ? pick.name : 'floor'}
            src={boarder ? pick.model : floor}
            alt={boarder ? pick.type + ' room layout' : 'Model of floor 2, four bedrooms'}
          />
          {boarder
            ? options.map(([x, y, name, description]) => (
                <button
                  key={name}
                  className="lu-point"
                  style={{ left: x + '%', top: y + '%' }}
                  aria-label={name}
                  onClick={() => open(name, [pick.name, description])}
                >
                  <Plus size={16} />
                  <span>{name}</span>
                </button>
              ))
            : units.map((u, i) => (
                <button
                  key={u.no}
                  className={'lu-pin lu-' + status(u)}
                  aria-label={'Room ' + u.no + ', ' + status(u)}
                  style={{ left: u.x + '%', top: u.y + '%' }}
                  aria-pressed={index === i}
                  onClick={() => choose(i)}
                >
                  <i />
                  {u.no}
                </button>
              ))}
        </div>
      )}
      <div className="lu-dock">
        <div>
          <b>{boarder ? pick.name : 'Solana House'}</b>
          <span>{boarder ? pick.size + ' m² · ' + pick.type + ' room' : '4 rooms · 6 beds'}</span>
        </div>
        {boarder ? (
          <div className="lu-arrows">
            <button
              aria-label="Previous room"
              onClick={() => choose((index + choices.length - 1) % choices.length)}
            >
              <ChevronLeft />
            </button>
            <button aria-label="Next room" onClick={() => choose((index + 1) % choices.length)}>
              <ChevronRight />
            </button>
          </div>
        ) : (
          <div className="lu-legend">
            {['Available', 'Pending', 'Full'].map((s) => (
              <span key={s} className={'lu-' + s}>
                <i />
                {s}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function Cost({ pick, booked, schedule, open }) {
  const [period, setPeriod] = useState(0)
  const monthly = pick.rent + pick.bills + pick.net
  const upfront = pick.rent * 2
  const rows = period
    ? [
        [House, 'First month', pick.rent],
        [Wallet, 'Refundable deposit', pick.rent],
        [Banknote, 'Booking fee', 0],
      ]
    : [
        [House, 'Base rent', pick.rent],
        [Zap, 'Utilities (est.)', pick.bills],
        [Wifi, 'Internet', pick.net],
      ]
  return (
    <section className="lu-panel lu-cost">
      <div className="lu-pair">
        <h2>Cost planner</h2>
        <button
          className="lu-info"
          aria-label="How costs are estimated"
          onClick={() =>
            open('Cost assumptions', [
              'Estimates are per person. Your actual utility cost depends on usage.',
              'Monthly estimate|Rent + utilities + Wi-Fi',
              'Move-in|First rent + refundable deposit',
              'Utilities and internet are billed at month end.',
            ])
          }
        >
          i
        </button>
      </div>
      <div className="lu-switch">
        {['Monthly', 'Move-in'].map((v, i) => (
          <button key={v} onClick={() => setPeriod(i)} aria-pressed={i === period}>
            {v}
          </button>
        ))}
      </div>
      <div className="lu-figure">
        <strong>{cash(period ? upfront : monthly)}</strong>
        <span>{period ? 'due at move-in' : '/ month'}</span>
      </div>
      <div className="lu-split">
        {rows.map(([, title, cost]) => (
          <i key={title} style={{ flex: cost }} />
        ))}
      </div>
      <div className="lu-finance">
        {rows.map(([Icon, title, cost]) => (
          <div className="lu-line" key={title}>
            <span>
              <Icon />
              {title}
            </span>
            <b>{cost ? cash(cost) : period ? 'None' : 'Included'}</b>
          </div>
        ))}
      </div>
      <button className="lu-main" onClick={schedule}>
        {booked ? (
          <>
            <CalendarDays size={17} />
            {booked.day.replace('December', 'Dec')} · {booked.time} requested
          </>
        ) : (
          <>
            Request a viewing <ArrowRight size={17} />
          </>
        )}
      </button>
    </section>
  )
}

function Inspector({ unit, approved, toggle, open }) {
  const free = unit.beds - unit.people.length
  const show = () =>
    open('Room ' + unit.no, [
      unit.beds === 1 ? 'Private room' : 'Shared room',
      'Rent per bed|' + cash(unit.rate),
      'Open beds|' + free,
      ...unit.people.map((p, i) => 'Bed ' + (i + 1) + '|' + p),
      ...(unit.request ? ['Request|' + unit.request, 'Move-in|' + unit.move] : []),
    ])
  return (
    <section className="lu-panel lu-inspector">
      <div className="lu-pair">
        <h2>Room {unit.no}</h2>
        <span className={'lu-state lu-' + status(unit)}>
          <i />
          {status(unit)}
        </span>
      </div>
      <div className="lu-figure">
        <strong>{cash(unit.rate)}</strong>
        <span>/ bed per month</span>
      </div>
      <div className="lu-beds">
        {Array.from({ length: unit.beds }, (_, i) => (
          <button key={i} onClick={show} className={unit.people[i] ? 'lu-occupied' : ''}>
            <BedDouble />
            {unit.people[i] || 'Open bed'}
          </button>
        ))}
      </div>
      <div className="lu-finance">
        <div className="lu-line">
          <span>
            <Users />
            Booked beds
          </span>
          <b>
            {unit.people.length} of {unit.beds}
          </b>
        </div>
        <div className="lu-line">
          <span>
            <CircleDollarSign />
            Monthly rent booked
          </span>
          <b>{cash(unit.rate * unit.people.length)}</b>
        </div>
      </div>
      {unit.no === 201 ? (
        <>
          <button className="lu-request" onClick={show}>
            <span>MS</span>
            <span>
              <b>Mia Santos</b>Move-in · December 21
            </span>
            <ArrowUpRight size={16} />
          </button>
          <button className="lu-main" onClick={toggle}>
            {approved ? 'Undo approval' : 'Approve request'}
            <Check size={17} />
          </button>
        </>
      ) : (
        <button className="lu-main" onClick={show}>
          Room details <ArrowRight size={17} />
        </button>
      )}
    </section>
  )
}

function Popover({ children, close, title }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog
      aria-label={title}
      className="lu-popup"
      ref={ref}
      onClose={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <button className="lu-close" aria-label="Close" onClick={close}>
        <X size={20} />
      </button>
      {children}
    </dialog>
  )
}

export default function Lucent({ role, open }) {
  const boarder = role === 'boarder'
  const [index, setIndex] = useState(0)
  const [saved, setSaved] = useState([0, 1])
  const [approved, setApproved] = useState(false)
  const [bookings, setBookings] = useState({})
  const [modal, setModal] = useState(null)
  const [enlarged, setEnlarged] = useState(null)
  const [onlySaved, only] = useState(false)
  const [section, selectSection] = useState(0)
  const list = useRef(null)
  const pick = choices[index] || choices[0]
  const units = rooms.map((r) =>
    approved && r.no === 201 ? { ...r, request: null, people: [r.request] } : r,
  )
  const unit = units[index]
  const filled = units.reduce((total, r) => total + r.people.length, 0)
  const booked = units.reduce((total, r) => total + r.rate * r.people.length, 0)
  const account = boarder ? 'Mia Santos' : 'Nico Cruz'
  const profile = () =>
    open(account, [
      'Role|' + (boarder ? 'Boarder' : 'Landlord'),
      'Location|Baybay City, Leyte',
      boarder ? 'Saved rooms|' + saved.length : 'Property|Solana House',
    ])
  const inbox = () =>
    open(
      'Messages',
      boarder
        ? [
            'Nico Cruz|We have a desk and a double bed in Room 201.',
            'Luz Dizon|Wi-Fi is included in the rent.',
          ]
        : ['Mia Santos|Can I move in on the 21st?', 'Trina Cruz|Thank you for the new desk.'],
    )
  const capacity = units.reduce((total, r) => total + r.rate * r.beds, 0)
  const summary = () =>
    open('Floor 2 · Solana House', [
      'Booked beds|' + filled + ' of 6',
      'Booked rent|' + cash(booked) + ' / month',
      'Open beds|' + (6 - filled),
      'Potential additional rent|' + cash(capacity - booked) + ' / month',
      'Includes approved move-ins. This is a projection of monthly rent.',
    ])
  const route = (i) => {
    if (i < 2) selectSection(i)
    if (!i) {
      window.scrollTo(0, 0)
      only(false)
    }
    if (i === 1) {
      only(boarder)
      list.current.scrollIntoView({ block: 'start' })
    }
    if (i === 2) {
      if (boarder) {
        const scheduled = Object.entries(bookings).filter(([, v]) => v)
        open(
          'Viewing requests',
          scheduled.length
            ? scheduled.map(([n, v]) => choices[n].name + '|' + v.day + ' · ' + v.time + ' · Pending')
            : ['No viewings yet. Choose a room and request a viewing from its cost planner.'],
        )
      } else summary()
    }
    if (i === 3) inbox()
  }
  const navigate = (i) => {
    setIndex(i)
    selectSection(0)
    window.scrollTo(0, 0)
  }
  const close = () => setModal(null)
  const expand = (src) => {
    setEnlarged(src)
    setModal('Expanded view')
  }
  const notify = () =>
    open(
      'Notifications',
      boarder
        ? [
            'Solana House|One private room is available.',
            'Viewing requests|' + Object.values(bookings).filter(Boolean).length,
          ]
        : [
            'Room 201|' + (approved ? 'Mia’s request was approved.' : 'Mia requested a bed.'),
            'Availability|' + (6 - filled) + ' open beds',
          ],
    )
  const nav = boarder
    ? [
        [Compass, 'Explore'],
        [Heart, 'Saved'],
        [CalendarDays, 'Viewings'],
        [MessageCircle, 'Messages'],
      ]
    : [
        [LayoutGrid, 'Overview'],
        [BedDouble, 'Rooms'],
        [Wallet, 'Rent'],
        [MessageCircle, 'Messages'],
      ]
  return (
    <div className="lucent">
      <header>
        <div className="lu-frame">
          <Logo />
          <nav aria-label="Workspace">
            {nav.map(([Icon, label], i) => (
              <button key={label} aria-current={i === section ? 'page' : undefined} onClick={() => route(i)}>
                <Icon />
                {label}
              </button>
            ))}
          </nav>
          <div className="lu-account">
            <button aria-label="Notifications" onClick={notify}>
              <Bell size={20} />
            </button>
            <button aria-label={account} onClick={profile}>
              {boarder ? 'MS' : 'NC'}
            </button>
          </div>
        </div>
      </header>
      <main className="lu-frame">
        <div className="lu-page">
          <div>
            <h1>{boarder ? 'Room explorer' : 'Floor overview'}</h1>
            <div className="lu-context">
              {boarder ? (
                <>
                  <MapPin />
                  {pick.area}, Baybay City <i /> <Star fill="currentColor" />
                  {pick.rating}
                </>
              ) : (
                <>
                  <Building2 />
                  Solana House <i /> {6 - filled} {filled === 5 ? 'open bed' : 'open beds'}
                </>
              )}
            </div>
          </div>
          <button
            className="lu-outline"
            aria-label={boarder ? 'Compare rooms' : 'Rent overview'}
            onClick={boarder ? () => setModal('Compare rooms') : summary}
          >
            {boarder ? (
              <>
                <ArrowLeftRight />
                Compare rooms
              </>
            ) : (
              <>
                <Wallet />
                Rent overview
              </>
            )}
          </button>
        </div>
        <div className="lu-layout">
          <Canvas {...{ boarder, pick, index, units, open }} choose={setIndex} enlarge={expand} />
          <div className="lu-side">
            {boarder ? (
              <Cost
                {...{ pick, open }}
                booked={bookings[index]}
                schedule={() => setModal('Viewing request')}
              />
            ) : (
              <Inspector {...{ unit, approved, open }} toggle={() => setApproved(!approved)} />
            )}
          </div>
        </div>
        <section className="lu-list" ref={list}>
          <div className="lu-pair">
            <h2>{boarder ? (onlySaved ? 'Saved rooms' : 'Rooms to explore') : 'Rooms on this floor'}</h2>
            {boarder ? (
              <button
                className="lu-filter"
                aria-pressed={onlySaved}
                onClick={() => {
                  only(!onlySaved)
                  selectSection(onlySaved ? 0 : 1)
                }}
              >
                {onlySaved ? (
                  'All rooms'
                ) : (
                  <>
                    <Heart size={15} />
                    Saved ({saved.length})
                  </>
                )}
              </button>
            ) : (
              <span className="lu-count">
                <CircleCheck size={16} />
                {filled} of 6 beds booked
              </span>
            )}
          </div>
          <div className="lu-items">
            {boarder
              ? choices.map((r, i) =>
                  onlySaved && !saved.includes(i) ? null : (
                    <article key={r.name} className={i === index ? 'lu-chosen' : ''}>
                      <button className="lu-place" aria-pressed={i === index} onClick={() => navigate(i)}>
                        <img src={r.image} alt="" />
                        <span>
                          <b>{r.name}</b>
                          <span>
                            {r.area} · {r.type}
                          </span>
                          <span>
                            <strong>{cash(r.rent)}</strong> / month
                          </span>
                        </span>
                      </button>
                      <button
                        className="lu-save"
                        aria-pressed={saved.includes(i)}
                        aria-label={'Save ' + r.name}
                        onClick={() =>
                          setSaved(saved.includes(i) ? saved.filter((x) => x !== i) : [...saved, i])
                        }
                      >
                        <Heart size={17} />
                      </button>
                    </article>
                  ),
                )
              : units.map((u, i) => (
                  <button
                    className={'lu-unit ' + (index === i ? 'lu-chosen' : '')}
                    aria-pressed={i === index}
                    key={u.no}
                    onClick={() => navigate(i)}
                  >
                    <span className="lu-pair">
                      <b>Room {u.no}</b>
                      <span className={'lu-state lu-' + status(u)}>
                        <i />
                        {status(u)}
                      </span>
                    </span>
                    <span>
                      {u.beds === 1 ? 'Private' : 'Twin'} · {u.people.length}/{u.beds} booked
                    </span>
                    <span className="lu-small-bar">
                      {Array.from({ length: u.beds }, (_, j) => (
                        <i key={j} className={u.people[j] ? 'lu-taken' : ''} />
                      ))}
                    </span>
                  </button>
                ))}
            {boarder && onlySaved && !saved.length && (
              <p>Choose All rooms and tap a heart to add a favorite.</p>
            )}
          </div>
        </section>
      </main>
      {modal && (
        <Popover {...{ close }} title={modal}>
          {modal === 'Expanded view' ? (
            <img src={enlarged} className="lu-large" alt={boarder ? pick.name : 'Floor 2'} />
          ) : modal === 'Viewing request' ? (
            <Tour
              pick={pick}
              booked={bookings[index]}
              save={(date) => setBookings({ ...bookings, [index]: date })}
              close={close}
            />
          ) : (
            <div className="lu-compare">
              <h2>Compare rooms</h2>
              <p>Estimates per person, including utilities and internet.</p>
              {choices.map((r, i) => (
                <button
                  key={r.name}
                  onClick={() => {
                    navigate(i)
                    close()
                  }}
                >
                  <img src={r.image} alt="" />
                  <span>
                    <b>{r.name}</b>
                    {r.type}
                  </span>
                  <span>
                    <b>{cash(r.rent + r.bills + r.net)} / mo</b>
                    {cash(2 * r.rent)} move-in
                  </span>
                  <ChevronRight size={18} />
                </button>
              ))}
            </div>
          )}
        </Popover>
      )}
    </div>
  )
}
