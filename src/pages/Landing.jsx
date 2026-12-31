import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Columns3,
  Map as MapIcon,
  MapPin,
  MessagesSquare,
  Search,
  ShieldCheck,
  Star,
  Wallet,
} from 'lucide-react'
import { useBannerParallax } from '../hooks/useMotion'
import { fetchReviewHighlights } from '../api/reviews'
import { USE_API } from '../config/api'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { formatPeso } from '../data/mockData'
import { homeInventory } from '../data/homeInventory'
import { freeSlotsOf } from '../data/rooms'
import { ListingsError, ListingsLoading } from '../components/listings/ListingsStatus'
import { Stars } from '../components/reviews/Stars'
import { ArrowLink, BannerPhoto, PillLink, photo } from '../components/site/SiteParts'
import FeaturedRooms, { ReviewSpotlight } from '../components/site/FeaturedRooms'
import HeroSearch from '../components/site/HeroSearch'
import { CountUp } from '../components/ui/CountUp'
import '../styles/home.css'

const HERO_TRUST = [
  'Admin-reviewed listings',
  'Free for boarders',
  'Direct landlord messaging',
]

// Benefit-led value propositions paired with the exact RoomEase feature that delivers each outcome.
const BOARDER_BENEFITS = [
  {
    icon: Clock,
    benefit: 'Skip wasted house visits',
    detail: 'See real open-bed counts and exact distance from VSU on the map before you travel across town.',
  },
  {
    icon: Wallet,
    benefit: 'Know your full monthly cost',
    detail: 'Check monthly rent alongside water, electricity, Wi-Fi and deposit terms before sending a request.',
  },
  {
    icon: Columns3,
    benefit: 'Compare side by side, pressure-free',
    detail: 'Line up three boarding houses together, review curfew and visitor policies, and message landlords directly.',
  },
  {
    icon: ShieldCheck,
    benefit: 'Move in with verified confidence',
    detail: 'Every property is reviewed by an administrator first, and only checked-in boarders can post reviews.',
  },
]

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    icon: Search,
    title: 'Search by area & budget',
    body: 'Filter open beds near VSU or town center by room type, monthly rent and house rules before you make the trip.',
    to: '/rooms?available=1#room-results',
    action: 'Browse open rooms',
  },
  {
    step: '02',
    icon: MessagesSquare,
    title: 'Compare & ask directly',
    body: 'Compare up to three boarding houses side by side, read verified boarder reviews and message the landlord about bills or a visit.',
    to: '/rooms?view=map&available=1#room-results',
    action: 'Explore on map',
  },
  {
    step: '03',
    icon: CalendarCheck,
    title: 'Request your move-in date',
    body: 'Send a free reservation request with your preferred arrival date. Your stay is confirmed once the landlord approves it.',
    to: '/services',
    action: 'See full guide',
  },
]

const TRUST_POINTS = [
  ['Admin-reviewed listings', 'Every new boarding house is checked before it appears in search.'],
  ['Upfront rent & house rules', 'Compare up to three houses, utilities and deposits side by side.'],
  ['No booking or platform fee', 'Request a room for free. Your stay is confirmed once the landlord approves.'],
]

const LANDLORD_BENEFITS = [
  ['Live bed availability', 'Update open beds, room types and monthly rent anytime from one dashboard.'],
  ['Organized reservation inbox', 'Reply to boarder questions and approve or decline move-in requests in one place.'],
  ['Free to list, no commissions', 'Administrators review your listing so VSU students and Baybay renters trust it immediately.'],
]

const HOME_FAQS = [
  [
    'Can I browse rooms without creating an account?',
    'Yes. You can search listings, compare up to three houses and view the map without signing in. Create a free account when you want to save favorites, message a landlord or request a room.',
  ],
  [
    'Does RoomEase charge a fee for boarders or landlords?',
    'No. RoomEase is free for both boarders and landlords. Confirm monthly rent, deposits and utility inclusions directly with the landlord before agreeing to a stay.',
  ],
  [
    'Does sending a request guarantee a bed right away?',
    'Sending a request shares your preferred move-in date with the landlord. Your stay is confirmed once the landlord reviews and approves it in your dashboard.',
  ],
  [
    'How are boarding houses and reviews verified?',
    'Administrators review new listings before publication, and only boarders with a recorded move-in at a property can leave a review.',
  ],
]

function initialsOf(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'B'
  return parts.length === 1 ? parts[0][0].toUpperCase() : `${parts[0][0]}${parts.at(-1)[0]}`.toUpperCase()
}

function openBedsTotal(open) {
  return open.reduce((total, house) => {
    const counted = house.roomCounts?.freeSlots
    if (typeof counted === 'number') return total + counted
    const rooms = house.roomOptions ?? house.rooms ?? []
    return total + rooms.reduce((sum, room) => sum + (room.freeSlots ?? freeSlotsOf(room)), 0)
  }, 0)
}

function buildReviewData(listings, demoReviews, apiData) {
  const byId = new Map(listings.map((house) => [house.id, house]))
  const source = USE_API ? (apiData?.reviews ?? []) : demoReviews
  const matched = source
    .map((review) => ({ review, listing: byId.get(review.listingId) }))
    .filter(({ listing, review }) => listing && review.comment?.trim())

  // Prefer high-rated quotes from distinct houses so visitors hear a breadth of stays.
  const ranked = [...matched].sort((a, b) => (b.review.rating - a.review.rating) || String(b.review.date ?? '').localeCompare(String(a.review.date ?? '')))
  const distinct = []
  const usedHouses = new Set()
  for (const item of ranked) {
    if (usedHouses.has(item.listing.id)) continue
    usedHouses.add(item.listing.id)
    distinct.push(item)
  }
  const pool = distinct.length >= 3 ? distinct : [...distinct, ...ranked.filter((item) => !distinct.includes(item))]

  const spotlight = pool.slice(0, 3)
  const extraStories = pool.slice(3, 6)
  const stories = extraStories.length >= 3 ? extraStories : [...extraStories, ...spotlight].slice(0, 3)

  if (USE_API && apiData) {
    return {
      spotlight,
      stories,
      count: Number(apiData.count) || matched.length,
      average: Number(apiData.average) || 0,
    }
  }
  const count = matched.length
  const average = count ? matched.reduce((sum, { review }) => sum + (Number(review.rating) || 0), 0) / count : 0
  return { spotlight, stories, count, average }
}

function Hero() {
  const banner = useBannerParallax()
  return (
    <header ref={banner} className="site-banner home-hero">
      <BannerPhoto image={photo('pages/home-day-night')} dayNight />
      <div className="ui-wrap body">
        <h1>
          <span className="line-mask"><span className="line-rise">Find your room in</span></span>
          <span className="line-mask"><span className="line-rise" style={{ '--line-i': 1 }}><em>Baybay City</em></span></span>
        </h1>
        <p className="lede">Compare monthly rent, room types and real open beds in boarding houses near VSU and around town.</p>
        <HeroSearch />
        <nav className="home-shortcuts" aria-label="Quick searches">
          <span>Quick searches</span>
          <Link viewTransition to="/rooms?sort=nearest&from=vsu&available=1#room-results">Closest to VSU</Link>
          <Link viewTransition to="/rooms?max=3000&available=1#room-results">Up to ₱3,000</Link>
          <Link viewTransition to="/rooms?view=map#room-results"><MapIcon size={16} aria-hidden="true" /> Map view</Link>
        </nav>
        <ul className="home-trust" aria-label="RoomEase assurances">
          {HERO_TRUST.map((item) => (
            <li key={item}>
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </header>
  )
}

function HomePulse({ open, openBeds, types, areas }) {
  const rents = types.map(({ rent }) => rent).filter((rent) => rent > 0)
  const lowestRent = rents.length ? Math.min(...rents) : 0

  return (
    <section className="home-pulse-band" aria-label="Live directory summary">
      <div className="ui-wrap">
        <dl className="home-pulse reveal-stagger">
          <div>
            <dt>Open houses</dt>
            <dd className="stat-num"><CountUp value={open.length} duration={850} /></dd>
          </div>
          <div>
            <dt>Beds available</dt>
            <dd className="stat-num"><CountUp value={openBeds} duration={950} /></dd>
          </div>
          <div>
            <dt>Areas covered</dt>
            <dd className="stat-num"><CountUp value={Math.max(1, areas.length)} duration={850} /></dd>
          </div>
          {lowestRent > 0 && (
            <div>
              <dt>Starting monthly rent</dt>
              <dd className="stat-num"><CountUp value={lowestRent} format={formatPeso} duration={1050} /></dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  )
}

// Category illustrations are never used as property photos.
const typeImages = {
  'Single Room': 'home/single-room',
  'Private Room': 'home/private-room',
  'Double Sharing': 'home/double-sharing',
  'Bed Spacer': 'home/bed-spacer',
  Dormitory: 'room-types/dormitory',
}

function RoomTypes({ types }) {
  if (types.length < 2) return null
  return (
    <section id="room-types" className="home-band" aria-labelledby="room-types-heading">
      <div className="ui-wrap">
        <div className="home-heading reveal">
          <div className="home-heading-copy">
            <span className="home-eyebrow">Room options</span>
            <h2 id="room-types-heading">Browse by room type</h2>
            <p className="home-subhead">Choose the privacy level and monthly rate that fits your stay.</p>
          </div>
          <Link viewTransition to="/rooms#room-results">All rooms <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
        <div className="home-types reveal-stagger">
          {types.map(({ name, rent }) => (
            <Link viewTransition className="home-type" key={name}
              to={`/rooms?roomType=${encodeURIComponent(name)}&available=1&sort=price-asc#room-results`}>
              <img src={photo(typeImages[name])} alt="" />
              <span className="home-type-arrow" aria-hidden="true"><ArrowUpRight size={16} /></span>
              <strong>{name}</strong>
              <span>{rent > 0 ? `From ${formatPeso(rent)} / month` : 'See available rooms'}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function Benefits() {
  return (
    <section id="why-roomease" className="home-band" aria-labelledby="benefits-heading">
      <div className="ui-wrap home-benefits-split">
        <div className="home-benefits-media reveal-photo">
          <img src={photo('pages/about-story-1')} alt="" loading="lazy" />
        </div>
        <div className="home-benefits-copy">
          <div className="reveal">
            <span className="home-eyebrow">Why RoomEase</span>
            <h2 id="benefits-heading">See what you are paying for before you commute</h2>
            <p className="home-subhead">Every listing pairs clear pricing, utility notes and house rules so you only visit places that fit your stay.</p>
          </div>
          <ul className="home-benefits-grid reveal-stagger">
            {BOARDER_BENEFITS.map(({ icon: Icon, benefit, detail }) => (
              <li key={benefit} className="home-benefit-card">
                <span className="home-step-icon" aria-hidden="true"><Icon size={20} /></span>
                <h3>{benefit}</h3>
                <p>{detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function Areas({ areas }) {
  if (!areas.length) return null
  const path = (area) => `/rooms?location=${encodeURIComponent(area)}&available=1&sort=price-asc#room-results`
  return (
    <section id="areas" className="home-band home-band--tinted" aria-labelledby="areas-heading">
      <div className="ui-wrap home-areas reveal-stagger">
        <div className="home-areas-copy">
          <span className="home-eyebrow">Neighborhoods</span>
          <h2 id="areas-heading">Explore by area</h2>
          <p className="home-subhead">Starting monthly rents for boarding houses with open beds across Baybay City.</p>
          <div className="home-area-list">
            {areas.map(({ name, count, rent }) => (
              <Link viewTransition className="home-area" key={name} to={path(name)}>
                <MapPin size={19} aria-hidden="true" />
                <span><strong>{name}</strong><small>{count} {count === 1 ? 'house' : 'houses'}</small></span>
                {rent > 0 && <span className="stat-num">From {formatPeso(rent)}/mo</span>}
                <ChevronRight size={18} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
        <Link viewTransition className="home-map reveal-photo" to="/rooms?view=map&available=1#room-results">
          <img src={photo('home/baybay')} alt="" loading="lazy" />
          <span><MapIcon size={17} aria-hidden="true" /> See houses on map</span>
        </Link>
      </div>
    </section>
  )
}

function HowItWorks() {
  return (
    <section id="how-it-works" className="home-band" aria-labelledby="how-heading">
      <div className="ui-wrap">
        <div className="home-heading reveal">
          <div className="home-heading-copy">
            <span className="home-eyebrow">How it works</span>
            <h2 id="how-heading">Three steps to your next room</h2>
            <p className="home-subhead">Check real availability, talk to the landlord and confirm your stay before you travel.</p>
          </div>
          <Link viewTransition to="/services">Full guide <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
        <ol className="home-steps reveal-stagger">
          {HOW_IT_WORKS_STEPS.map(({ step, icon: Icon, title, body, to, action }) => (
            <li key={step} className="home-step-card">
              <div className="home-step-top">
                <span className="home-step-icon" aria-hidden="true"><Icon size={20} /></span>
                <span className="home-step-num" aria-hidden="true">{step}</span>
              </div>
              <h3>{title}</h3>
              <p>{body}</p>
              <Link viewTransition className="home-step-link" to={to}>
                {action} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function ReinforcingStatement({ openBeds, reviewCount, reviewAverage }) {
  const proofParts = []
  if (reviewCount > 0 && reviewAverage > 0) {
    proofParts.push(`${reviewAverage.toFixed(1)} average from ${reviewCount} verified ${reviewCount === 1 ? 'stay' : 'stays'}`)
  }
  if (openBeds > 0) {
    proofParts.push(`${openBeds} open ${openBeds === 1 ? 'bed' : 'beds'} ready to request`)
  }
  proofParts.push('Zero booking fees')

  return (
    <section id="reinforce" className="home-band home-band--tinted" aria-labelledby="reinforce-heading">
      <div className="ui-wrap">
        <div className="home-reinforce reveal">
          <span className="home-eyebrow">Built for Baybay City boarders</span>
          <h2 id="reinforce-heading">
            Compare open beds, utility terms and verified reviews in one place, without paying a booking fee.
          </h2>
          <p className="home-reinforce-proof">
            {proofParts.join(' · ')}
          </p>
          <div className="home-reinforce-actions">
            <PillLink to="/rooms?available=1#room-results" variant="primary" arrow>
              Find my open room
            </PillLink>
            <PillLink to="/rooms?view=map&available=1#room-results" variant="outline">
              Explore the map
            </PillLink>
          </div>
        </div>
      </div>
    </section>
  )
}

function Guide({ highlights }) {
  return (
    <section id="guide" className="home-band" aria-labelledby="guide-heading">
      <div className="ui-wrap">
        <div className="home-guide reveal">
          <div className="home-guide-copy">
            <div className="home-guide-head">
              <span className="home-guide-badge" aria-hidden="true"><ShieldCheck size={22} /></span>
              <span className="home-eyebrow">Boarder peace of mind</span>
            </div>
            <h2 id="guide-heading">Before you move in</h2>
            <p className="home-subhead">Everything you need to check rent, house rules and landlord terms before committing.</p>
            <ul className="home-trust-list">
              {TRUST_POINTS.map(([label, detail]) => (
                <li key={label}>
                  <CheckCircle2 size={18} aria-hidden="true" />
                  <span><strong>{label}</strong> — {detail}</span>
                </li>
              ))}
            </ul>
            <Link viewTransition to="/services">How RoomEase works <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          {highlights.length > 0 ? <ReviewSpotlight reviews={highlights} /> :
            <img className="reveal-photo" alt="" loading="lazy" src={photo('pages/about-story-2')} />}
        </div>
      </div>
    </section>
  )
}

function BoarderStories({ stories, count, average }) {
  if (stories.length < 2) return null
  return (
    <section id="boarder-reviews" className="home-band home-band--tinted" aria-labelledby="stories-heading">
      <div className="ui-wrap">
        <div className="home-heading reveal">
          <div className="home-heading-copy">
            <span className="home-eyebrow">Verified social proof</span>
            <h2 id="stories-heading">What real boarders say after moving in</h2>
            <p className="home-subhead">Reviews unlock only after a recorded move-in, so every rating reflects an actual stay.</p>
          </div>
          {count > 0 && average > 0 && (
            <div className="home-rating-summary" aria-label={`Rated ${average.toFixed(1)} out of 5 across ${count} verified stays`}>
              <span className="home-rating-score stat-num">{average.toFixed(1)}</span>
              <div>
                <div className="home-rating-stars" aria-hidden="true">
                  <Star size={15} fill="currentColor" />
                  <span>out of 5</span>
                </div>
                <small>{count} verified {count === 1 ? 'stay' : 'stays'}</small>
              </div>
            </div>
          )}
        </div>
        <div className="home-stories-grid reveal-stagger">
          {stories.map(({ review, listing }) => (
            <article key={review.id} className="home-story-card">
              <div className="home-story-top">
                <Stars value={review.rating} size={15} />
                <span className="home-story-verified">
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Verified stay
                </span>
              </div>
              <blockquote>“{review.comment}”</blockquote>
              <footer className="home-story-footer">
                <span className="home-story-avatar" aria-hidden="true">{initialsOf(review.name)}</span>
                <div className="home-story-meta">
                  <strong>{review.name}</strong>
                  <Link viewTransition to={`/rooms/${listing.id}#reviews`}>
                    {listing.name}{listing.area ? ` · ${listing.area}` : ''}
                  </Link>
                </div>
              </footer>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function LandlordSection({ user }) {
  return (
    <section id="for-landlords" className="home-band" aria-labelledby="landlord-heading">
      <div className="ui-wrap home-landlord-split">
        <div className="home-landlord-copy reveal">
          <span className="home-eyebrow">For boarding house owners</span>
          <h2 id="landlord-heading">Fill open beds faster without agency fees</h2>
          <p className="home-subhead">
            Publish your rooms, photos, monthly rent and house rules in minutes to reach VSU students and Baybay City boarders looking right now.
          </p>
          <ul className="home-trust-list">
            {LANDLORD_BENEFITS.map(([label, detail]) => (
              <li key={label}>
                <CheckCircle2 size={18} aria-hidden="true" />
                <span><strong>{label}</strong> — {detail}</span>
              </li>
            ))}
          </ul>
          <div className="home-landlord-actions">
            {!user && (
              <PillLink to="/signup" state={{ role: 'landlord' }} variant="primary" arrow>
                List your boarding house free
              </PillLink>
            )}
            {user?.role === 'landlord' && (
              <PillLink to="/landlord/listings" variant="primary" arrow>
                Manage your listings
              </PillLink>
            )}
            {user?.role === 'boarder' && (
              <ArrowLink to="/contact">Ask about listing a property</ArrowLink>
            )}
          </div>
        </div>
        <div className="home-landlord-media reveal-photo">
          <img src={photo('pages/about-cta')} alt="" loading="lazy" />
        </div>
      </div>
    </section>
  )
}

function HomeFaq() {
  const [open, setOpen] = useState(0)
  return (
    <section id="home-faq" className="home-band home-band--tinted" aria-labelledby="home-faq-heading">
      <div className="ui-wrap home-faq-grid">
        <div className="home-faq-intro reveal">
          <span className="home-eyebrow">Common questions</span>
          <h2 id="home-faq-heading">Answers before you request</h2>
          <p className="home-subhead">Clear details on browsing, fees and how landlord approval works on RoomEase.</p>
          <Link viewTransition className="home-inline-link" to="/contact#faq">
            All FAQs & contact <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="home-faq-list">
          {HOME_FAQS.map(([question, answer], index) => {
            const expanded = open === index
            return (
              <div className="home-faq-item reveal" key={question}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`home-faq-answer-${index}`}
                    onClick={() => setOpen(expanded ? -1 : index)}
                  >
                    <span>{question}</span>
                    <ChevronDown size={20} aria-hidden="true" />
                  </button>
                </h3>
                <div id={`home-faq-answer-${index}`} className="home-faq-answer" aria-hidden={!expanded}>
                  <p>{answer}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function ClosingCta({ user }) {
  const isLandlord = user?.role === 'landlord'
  const isBoarder = user?.role === 'boarder'
  return (
    <section id="get-started" className="home-band home-band--closing" aria-labelledby="closing-cta-heading">
      <div className="ui-wrap">
        <div className="home-cta reveal">
          <div className="home-cta-copy">
            <span className="home-eyebrow">Get started in Baybay City</span>
            <h2 id="closing-cta-heading">
              {isLandlord
                ? 'Keep your boarding house listings up to date'
                : 'Ready to find your next room, or fill an open bed?'}
            </h2>
            <p>
              {isLandlord
                ? 'Update open beds, reply to boarder messages and review incoming reservation requests from your dashboard.'
                : 'Browse available rooms around VSU and town center for free, or sign up as a landlord to publish your boarding house.'}
            </p>
            <p className="home-cta-note">
              Free to browse and request · No booking fees · Your contact details stay private
            </p>
          </div>
          <div className="home-cta-actions">
            <PillLink to="/rooms?available=1#room-results" variant="light" arrow>
              Find my open room
            </PillLink>
            {!user && (
              <PillLink to="/signup" state={{ role: 'landlord' }} variant="ghost">
                List your property <ArrowUpRight size={17} aria-hidden="true" />
              </PillLink>
            )}
            {isLandlord && (
              <PillLink to="/landlord/listings" variant="ghost">
                Manage listings <ArrowUpRight size={17} aria-hidden="true" />
              </PillLink>
            )}
            {isBoarder && (
              <PillLink to="/boarder/favorites" variant="ghost">
                Saved rooms <ArrowUpRight size={17} aria-hidden="true" />
              </PillLink>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default function Landing() {
  const { publicListings, listingsReady, listingsError, reloadListings, ratingOf, reviews } = useData()
  const { user } = useAuth()
  const [apiReviewData, setApiReviewData] = useState(null)

  useEffect(() => {
    if (!USE_API) return
    let current = true
    fetchReviewHighlights().then((result) => {
      if (current && result.ok) setApiReviewData(result)
    })
    return () => { current = false }
  }, [])

  const { open, types, areas } = homeInventory(publicListings, ratingOf)
  const openBeds = openBedsTotal(open)
  const reviewData = buildReviewData(listingsError ? [] : publicListings, reviews, apiReviewData)

  return (
    <>
      <Hero />
      {listingsError ? (
        <section className="home-band">
          <div className="ui-wrap"><ListingsError error={listingsError} onRetry={reloadListings} /></div>
        </section>
      ) : !listingsReady ? (
        <section className="home-band">
          <div className="ui-wrap"><ListingsLoading className="tw:md:w-1/3" /></div>
        </section>
      ) : open.length ? (
        <>
          <HomePulse open={open} openBeds={openBeds} types={types} areas={areas} />
          <RoomTypes types={types} />
          <FeaturedRooms listings={open} ratingOf={ratingOf} />
          <Benefits />
          {open.length > 1 && <Areas areas={areas} />}
          <HowItWorks />
          <ReinforcingStatement
            openBeds={openBeds}
            reviewCount={reviewData.count}
            reviewAverage={reviewData.average}
          />
        </>
      ) : (
        <>
          <section className="home-band">
            <div className="ui-wrap home-empty" role="status">
              <Search size={28} aria-hidden="true" />
              <h2>{publicListings.length ? 'No open beds right now' : 'No boarding houses listed yet'}</h2>
              {publicListings.length ? <Link to="/rooms#room-results">See all boarding houses <ArrowRight size={18} aria-hidden="true" /></Link> :
                <p>Check back for new listings in Baybay City.</p>}
            </div>
          </section>
          <Benefits />
          <HowItWorks />
        </>
      )}
      <Guide highlights={reviewData.spotlight} />
      <BoarderStories
        stories={reviewData.stories}
        count={reviewData.count}
        average={reviewData.average}
      />
      <LandlordSection user={user} />
      <HomeFaq />
      <ClosingCta user={user} />
    </>
  )
}


