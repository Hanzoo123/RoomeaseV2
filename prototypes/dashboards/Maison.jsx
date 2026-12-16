import { useState, useRef } from 'react'
import {
  ArrowUpRight,
  Bell,
  Building2,
  CalendarDays,
  ChartSpline,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Heart,
  House,
  KeyRound,
  MapPin,
  MessageCircle,
  Moon,
  SlidersHorizontal,
  Star,
  Sun,
  Wallet,
} from 'lucide-react'
import room from '../../public/images/pages/rooms-day-night.webp'
import casa from '../../public/images/home/private-room.webp'
import verde from '../../public/images/home/single-room.webp'
import sola from '../../public/images/home/double-sharing.webp'
import veranda from '../../public/images/pages/about-cta.webp'
import loft from '../../public/images/room-types/single-room.webp'
import './maison.css'

const residences = [
  {
    name: 'Casa Rosa',
    area: 'Poblacion',
    type: 'Private',
    rent: 3900,
    stars: '4.9',
    image: casa,
    beds: 10,
    taken: 9,
  },
  {
    name: 'Villa Verde',
    area: 'Near VSU',
    type: 'Single',
    rent: 3400,
    stars: '4.8',
    image: verde,
    beds: 8,
    taken: 7,
  },
  {
    name: 'Sola House',
    area: 'San Isidro',
    type: 'Twin',
    rent: 2900,
    stars: '4.9',
    image: sola,
    beds: 8,
    taken: 6,
  },
  {
    name: 'The Veranda',
    area: 'Poblacion',
    type: 'Private',
    rent: 4600,
    stars: '4.8',
    image: veranda,
    beds: 6,
    taken: 6,
  },
  {
    name: 'Mango Loft',
    area: 'Near VSU',
    type: 'Studio',
    rent: 4200,
    stars: '4.9',
    image: loft,
    beds: 4,
    taken: 3,
  },
]
const money = (n) => '₱' + n.toLocaleString('en-US')
const agenda = [
  ['10:00 AM', 'Room viewing', 'Lei Tan', 0, '03'],
  ['2:30 PM', 'Key handover', 'Anton Sy', 2, '02'],
  ['9:00 AM', 'Move-in', 'Bea Garcia', 1, '01'],
  ['1:00 PM', 'Room inspection', 'Ben Uy', 3, '06'],
  ['4:00 PM', 'Room viewing', 'Leo Valdez', 4, '02'],
  ['11:30 AM', 'Key handover', 'Ana Cruz', 1, '03'],
  ['8:00 AM', 'Move-in', 'Ria Dizon', 2, '04'],
  ['10:00 AM', 'Key handover', 'Mia Santos', 3, '03'],
]
const appointments = [[0, 1], [2], [3], [4], [5], [6], [7]]
const financials = [
  {
    month: 'December',
    rent: [35100, 23800, 17400, 27600, 12600],
    charged: [31200, 20400, 17400, 23000, 12600],
    history: [0, 14600, 26500, 26800, 43500, 55800, 62400, 71800, 83400, 89100, 91600, 104600],
  },
  {
    month: 'November',
    rent: [31200, 23800, 14500, 27600, 12600],
    charged: [31200, 23800, 14500, 27600, 12600],
    history: [0, 12000, 17500, 22800, 36000, 39100, 45200, 57200, 66200, 70900, 75000, 83200, 93200, 109700],
  },
]
const steps = [
  'Confirm your reservation',
  'Set a key pickup time',
  'Pack a valid ID',
  'Review the house rules',
]
const sum = (values) => values.reduce((a, b) => a + b, 0)
export function Emblem() {
  return (
    <svg aria-hidden="true" viewBox="0 0 42 46" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M4 42V17Q4 6 21 2Q38 6 38 17V42ZM9 42V18Q9 11 21 7Q33 11 33 18V42M14 42V21H23C30 21 29 31 23 31H14M20 31L29 42M2 42H40" />
      <path d="M21 12L22 15L25 16L22 17L21 20L20 17L17 16L20 15Z" stroke="none" fill="currentColor" />
    </svg>
  )
}
// A line drawing for the navigation panel, inspired by the carved timber balconies of Leyte.
export function Veranda() {
  return (
    <svg
      className="ma-etch"
      aria-hidden="true"
      viewBox="0 0 250 206"
      fill="none"
      stroke="currentColor"
      strokeWidth=".8"
    >
      <circle cx="135" cy="82" r="53" strokeDasharray="1 2" />
      <circle cx="135" cy="82" r="47" />
      <path d="M0 170Q52 164 125 170T250 168M0 177H250M32 185H207M58 191H187M90 197H145M59 171V97H211V171M42 100L88 64H185L228 100ZM66 97L134 47L197 97M68 100L134 52L196 100M82 100L134 60L185 100M54 136H218V140H54ZM56 106H215M53 165H221V170H53Z" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i} transform={'translate(' + (62 + 25 * i) + ',0)'}>
          <path d="M0 166V101H4V166M6 136V120A8 8 0 0 1 22 120V136M14 112V136M6 122H22M6 165V146H22V165M14 146V165M7 126H22" />
          {[8, 12, 16, 20].map((x) => (
            <path key={x} d={'M' + x + ' 128V136'} />
          ))}
        </g>
      ))}
      <path d="M119 99V88A14 14 0 1 1 147 88V99M133 74V100M119 89H147M39 172Q28 123 44 56M43 172Q31 123 44 56M224 169Q241 136 227 100M221 169Q236 136 227 100" />
      {[
        [44, 56, 1],
        [226, 101, 0.62],
      ].map(([x, y, s]) => (
        <g key={x} transform={'translate(' + x + ',' + y + ') scale(' + s + ')'}>
          {[-110, -66, -28, 13, 43, 88, 124].map((a, i) => (
            <g key={a} transform={'rotate(' + a + ') scale(' + (1 - 0.08 * (i % 3)) + ')'}>
              <path d="M0 0Q20 -28 50 3Q21 -17 0 0M3 -2Q29 -19 50 3" />
              {[8, 14, 21, 27, 32, 37].map((t) => (
                <path key={t} d={'M' + t + ' -9l-2 6'} />
              ))}
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}

function stayInfo(open) {
  open('The Veranda', [
    'Poblacion, Baybay City',
    'Reservation|Approved',
    'Room|03 · Private',
    'Move-in|Dec 21, 10 AM',
    'Monthly rent|₱4,600',
    'Deposit|₱4,600',
    'Due at move-in|₱9,200',
    'Included|Water and Wi-Fi',
  ])
}
function Stay({ open }) {
  const [night, setNight] = useState(false)
  return (
    <div className="ma-stay">
      <img className={'ma-photo ' + (night ? 'ma-night' : '')} alt="" src={room} />
      <button
        className="ma-light"
        aria-label={night ? 'Show daytime' : 'Show evening'}
        aria-pressed={night}
        onClick={() => setNight(!night)}
      >
        <Sun />
        <Moon />
      </button>
      <button className="ma-stay-info" onClick={() => stayInfo(open)}>
        <span>
          <small>
            <KeyRound size={14} /> Your next home
          </small>
          <strong>The Veranda</strong>
          <span>
            <MapPin size={15} />
            Poblacion, Baybay City <i /> Room 03
          </span>
        </span>
        <ArrowUpRight />
      </button>
    </div>
  )
}

function Arrival({ open }) {
  const [done, setDone] = useState([true, true, false, false])
  return (
    <div className="ma-panel ma-arrival">
      <div className="ma-between">
        <h2>Before you arrive</h2>
        <span className="ma-progress">{done.filter(Boolean).length} / 4</span>
      </div>
      <button
        className="ma-date"
        onClick={() =>
          open('Key pickup', [
            'Monday, December 21 at 10 AM',
            'Meet Nico at the main gate of The Veranda in Poblacion. Bring a valid ID and your move-in payment.',
            'First month|₱4,600',
            'Refundable deposit|₱4,600',
            'Total|₱9,200',
          ])
        }
      >
        <strong>21</strong>
        <span>
          <b>December 2026</b>
          <span>Monday · Key pickup at 10 AM</span>
        </span>
        <ChevronRight />
      </button>
      <div className="ma-steps">
        {steps.map((s, i) => (
          <button
            aria-pressed={done[i]}
            key={s}
            onClick={() => setDone(done.map((v, j) => (i === j ? !v : v)))}
          >
            <span>{done[i] && <Check size={13} />}</span>
            {s}
          </button>
        ))}
      </div>
      <button
        className="ma-primary"
        onClick={() =>
          open('Your house rules', [
            'Quiet hours|10 PM – 6 AM',
            'Visiting hours|9 AM – 7 PM',
            'Kitchen|Shared until 9 PM',
            'Pets|No pets',
            'The gate locks at 10 PM. Your key will open it after hours.',
          ])
        }
      >
        Read house rules <ArrowUpRight size={16} />
      </button>
    </div>
  )
}

function breakdown(open, data) {
  open(
    data.month + ' rent',
    residences
      .map((h, i) => h.name + '|' + money(data.charged[i]) + ' of ' + money(data.rent[i]))
      .concat(['Balance|' + money(sum(data.rent) - sum(data.charged))]),
  )
}
function Collections({ month, setMonth, open }) {
  const data = financials[month]
  const target = sum(data.rent),
    received = sum(data.charged)
  const coords = data.history.map((v, i) => [(i * 600) / (data.history.length - 1), 117 - (111 * v) / target])
  const path = coords.reduce((s, [x, y], i) => {
    if (!i) return 'M0 ' + y
    const [u, v] = coords[i - 1]
    return s + ' C' + (x + u) / 2 + ' ' + v + ' ' + (x + u) / 2 + ' ' + y + ' ' + x + ' ' + y
  }, '')
  return (
    <section className="ma-collections ma-panel">
      <div className="ma-between">
        <small>Rent collected</small>
        <label>
          <select aria-label="Month" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {financials.map((m, i) => (
              <option key={m.month} value={i}>
                {m.month} 2026
              </option>
            ))}
          </select>
          <ChevronDown size={14} />
        </label>
      </div>
      <div className="ma-money">
        {money(received)}
        <span>{((received / target) * 100).toFixed(month ? 0 : 1)}% collected</span>
      </div>
      <div className="ma-chart">
        <svg
          viewBox="0 0 600 125"
          preserveAspectRatio="none"
          role="img"
          aria-label={'Cumulative rent collections of ' + money(received) + ' in ' + data.month}
        >
          <defs>
            <linearGradient id="ma-gold" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#f6d39b" stopOpacity=".32" />
              <stop offset="1" stopColor="#f6d39b" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[10, 45, 80, 115].map((y) => (
            <path d={'M0 ' + y + 'H600'} key={y} stroke="#ffeed229" strokeDasharray="3 4" />
          ))}
          <path d={path + ' V125 H0Z'} fill="url(#ma-gold)" />
          <path d={path} stroke="#f7d6a5" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none" />
        </svg>
        <i style={{ top: coords.at(-1)[1] / 1.25 + '%' }} />
      </div>
      <div className="ma-between ma-labels">
        {(month ? [1, 8, 15, 22, 30] : [1, 4, 8, 11, 15]).map((d) => (
          <span key={d}>
            {data.month.slice(0, 3)} {d}
          </span>
        ))}
      </div>
      <div className="ma-totals">
        {[
          ['Expected', target],
          ['Outstanding', target - received],
        ].map(([s, v]) => (
          <div key={s}>
            <span>{s}</span>
            <b>{money(v)}</b>
          </div>
        ))}
        <button aria-label="Open rent breakdown" onClick={() => breakdown(open, data)}>
          Breakdown <ArrowUpRight size={16} />
        </button>
      </div>
    </section>
  )
}
function Schedule({ open }) {
  const [day, setDay] = useState(0)
  const [done, setDone] = useState([])
  return (
    <section className="ma-agenda ma-panel">
      <div className="ma-between">
        <h2>Your agenda</h2>
        <span>Dec 2026</span>
      </div>
      <div className="ma-week">
        {['T', 'W', 'T', 'F', 'S', 'S', 'M'].map((s, i) => (
          <button
            key={i}
            aria-pressed={day === i}
            aria-label={'December ' + (15 + i)}
            onClick={() => setDay(i)}
          >
            {s}
            <b>{15 + i}</b>
          </button>
        ))}
      </div>
      <div className="ma-schedule">
        {appointments[day].map((i) => {
          const [time, type, name, k, n] = agenda[i]
          return (
            <div key={i}>
              <button
                onClick={() =>
                  open(
                    type,
                    [
                      name,
                      'When|Dec ' + (day + 15) + ' · ' + time,
                      'Property|' + residences[k].name,
                      'Room|' + n,
                      'Status|' + (done.includes(i) ? 'Done' : 'Scheduled'),
                    ],
                    residences[k].image,
                  )
                }
              >
                <span>{time}</span>
                <span>
                  <b>{type}</b>
                  {name} · {residences[k].name}
                </span>
              </button>
              <button
                aria-label={type + ' complete'}
                aria-pressed={done.includes(i)}
                onClick={() => setDone(done.includes(i) ? done.filter((x) => x !== i) : [...done, i])}
              >
                <Check size={15} />
              </button>
            </div>
          )
        })}
      </div>
      <button
        className="ma-primary"
        onClick={() =>
          open(
            'December 15 – 21',
            agenda.map(
              ([time, title, name], i) =>
                'Dec ' +
                (15 + Math.max(0, i - 1)) +
                ' · ' +
                time +
                '|' +
                title +
                ' · ' +
                name +
                (done.includes(i) ? ' ✓' : ''),
            ),
          )
        }
      >
        View week <ArrowUpRight size={16} />
      </button>
    </section>
  )
}

export default function Maison({ role, open }) {
  const boarder = role === 'boarder'
  const name = boarder ? 'Mia Santos' : 'Nico Cruz'
  const [saved, setSaved] = useState([0, 2])
  const [filter, setFilter] = useState('All')
  const [month, setMonth] = useState(0)
  const list = useRef(null)
  const [active, activate] = useState(0)
  const filters = boarder ? ['All', 'Near VSU', 'Saved'] : ['All', 'Available', 'Full']
  const showList = (key) => {
    activate(key === 'Saved' ? 3 : 1)
    setFilter(key)
    list.current.scrollIntoView({ block: 'start' })
  }
  const names = boarder
    ? ['Explore', 'My stay', 'Saved', 'Messages']
    : ['Properties', 'Schedule', 'Rent', 'Messages']
  const messages = () =>
    boarder
      ? open('Nico Cruz', [
          'The Veranda · Room 03',
          'Nico · 8:45 AM|I’ll meet you at the gate at 10 on Monday. Bring your ID.',
          'Mia · 9:12 AM|Thank you! See you on the 21st.',
        ])
      : open('Messages', [
          'Lei Tan|Is the viewing still on for 10 AM?',
          'Mia Santos|Thank you! See you on the 21st.',
        ])
  const navigate = (i) => {
    if (i === 0) {
      activate(0)
      setFilter('All')
      window.scrollTo(0, 0)
    }
    if (i === 1) showList('All')
    if (i === 2)
      return boarder
        ? stayInfo(open)
        : open(
            'Upcoming appointments',
            agenda.map(
              ([time, type, person], k) =>
                'Dec ' + (15 + Math.max(k - 1, 0)) + ' · ' + time + '|' + type + ' · ' + person,
            ),
          )
    if (i === 3) return boarder ? showList('Saved') : breakdown(open, financials[month])
    if (i === 4) messages()
  }
  const nav = [
    [House, 'Overview'],
    [boarder ? Compass : Building2, names[0]],
    [boarder ? KeyRound : CalendarDays, names[1]],
    [boarder ? Heart : Wallet, names[2]],
    [MessageCircle, names[3]],
  ]
  const account = () =>
    open(name, [
      'Role|' + (boarder ? 'Boarder' : 'Landlord'),
      'Location|Baybay City',
      boarder ? 'Saved homes|' + saved.length : 'Managed properties|5',
    ])
  return (
    <div className="maison">
      <aside>
        <div className="ma-logo">
          <Emblem />
          RoomEase
        </div>
        <nav aria-label="Workspace">
          {nav.map(([Icon, label], i) => (
            <button key={label} aria-current={i === active ? 'page' : undefined} onClick={() => navigate(i)}>
              <Icon />
              {label}
              {label === 'Messages' && <i />}
            </button>
          ))}
        </nav>
        <Veranda />
        <button className="ma-profile" onClick={account}>
          <span>{boarder ? 'MS' : 'NC'}</span>
          <span>
            {name}
            <small>{role}</small>
          </span>
          <SlidersHorizontal size={16} />
        </button>
      </aside>
      <main>
        <div className="ma-top ma-between">
          <span>
            <CalendarDays size={15} /> Tuesday, December 15
          </span>
          <span className="ma-logo">
            <Emblem />
            RoomEase
          </span>
          <div>
            <button
              onClick={() =>
                open('Baybay City', [
                  'Leyte, Philippines',
                  'Local time|PHT · UTC+8',
                  boarder
                    ? 'Explore Poblacion, San Isidro and homes near VSU.'
                    : '5 properties across 3 neighborhoods.',
                ])
              }
            >
              <MapPin size={15} />
              Baybay City
            </button>
            <button
              className="ma-bell"
              aria-label="Notifications"
              onClick={() =>
                open(
                  'Notifications',
                  boarder
                    ? [
                        'Your reservation is approved for December 21.',
                        'Nico Cruz sent a message about key pickup.',
                      ]
                    : ['Lei Tan requested a viewing at 10 AM.', 'Rent remaining in December|₱11,900'],
                )
              }
            >
              <Bell size={19} />
            </button>
            <button className="ma-user" onClick={account}>
              {boarder ? 'MS' : 'NC'}
            </button>
          </div>
        </div>
        <header className="ma-between">
          <h1>
            Good morning, <em>{name.split(' ')[0]}.</em>
          </h1>
          <button
            className="ma-text"
            onClick={() =>
              boarder
                ? showList('All')
                : open('Portfolio summary', [
                    'Five properties · Baybay City',
                    'Occupancy|31 of 36 beds',
                    'Available|5 beds',
                    financials[month].month + ' rent|' + money(sum(financials[month].rent)),
                    'Collected|' + money(sum(financials[month].charged)),
                  ])
            }
          >
            {boarder ? 'Browse rooms' : 'Portfolio summary'}{' '}
            {boarder ? <ArrowUpRight size={17} /> : <ChartSpline size={18} />}
          </button>
        </header>
        <div className="ma-grid">
          <div>
            {boarder ? <Stay open={open} /> : <Collections month={month} setMonth={setMonth} open={open} />}
          </div>
          <div>{boarder ? <Arrival open={open} /> : <Schedule open={open} />}</div>
        </div>
        <section className="ma-homes" ref={list}>
          <div className="ma-between">
            <h2>{boarder ? 'Selected for you' : 'Your properties'}</h2>
            <div className="ma-filters">
              {filters.map((f) => (
                <button key={f} aria-pressed={filter === f} onClick={() => showList(f)}>
                  {f === 'Saved' ? f + ' (' + saved.length + ')' : f}
                </button>
              ))}
            </div>
          </div>
          <div className="ma-cards">
            {residences.map((r, i) => {
              if (
                (filter === 'Saved' && !saved.includes(i)) ||
                (filter === 'Near VSU' && r.area !== filter) ||
                (filter === 'Available' && r.beds === r.taken) ||
                (filter === 'Full' && r.beds !== r.taken)
              )
                return null
              return (
                <article key={r.name}>
                  <button
                    onClick={() =>
                      open(
                        r.name,
                        [
                          r.area + ' · Baybay City',
                          ...(boarder
                            ? [
                                'Room|' + r.type,
                                'Per month|' + money(r.rent),
                                'Move-in total|' + money(2 * r.rent),
                                'Includes one month of rent and a refundable deposit.',
                              ]
                            : [
                                financials[month].month + ' rent|' + money(financials[month].charged[i]),
                                'Remaining|' +
                                  money(financials[month].rent[i] - financials[month].charged[i]),
                                'Current occupancy|' + r.taken + ' of ' + r.beds,
                              ]),
                        ],
                        r.image,
                      )
                    }
                  >
                    <span className="ma-scene">
                      <img src={r.image} alt="" />
                    </span>
                    <span className="ma-between">
                      <strong>{r.name}</strong>
                      {boarder ? (
                        <span>
                          <Star size={12} fill="currentColor" />
                          {r.stars}
                        </span>
                      ) : (
                        <ArrowUpRight size={16} />
                      )}
                    </span>
                    <span>{boarder ? r.area + ' · ' + r.type : r.taken + ' of ' + r.beds + ' occupied'}</span>
                    <span className="ma-rate">
                      {boarder ? money(r.rent) : money(financials[month].charged[i])}{' '}
                      <span>
                        {boarder ? '/ month' : 'collected · ' + financials[month].month.slice(0, 3)}
                      </span>
                    </span>
                  </button>
                  {boarder && (
                    <button
                      className="ma-save"
                      aria-label={'Save ' + r.name}
                      aria-pressed={saved.includes(i)}
                      onClick={() =>
                        setSaved(saved.includes(i) ? saved.filter((k) => k !== i) : [...saved, i])
                      }
                    >
                      <Heart size={16} />
                    </button>
                  )}
                </article>
              )
            })}
            {filter === 'Saved' && !saved.length && <p>Tap a heart to add a home to your shortlist.</p>}
          </div>
        </section>
      </main>
    </div>
  )
}
