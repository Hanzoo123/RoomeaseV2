import { useState } from 'react'
import { useData } from '../../context/DataContext'
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator'
import { CtaCard, WhyChoose } from '../../components/site/Sections'
import { Dots, Eyebrow, PageBanner, PillLink, photo } from '../../components/site/SiteParts'

// The team, in the order the capstone paper lists them (from the PHP version's About page).
const TEAM = ['James Andrew P. Angcay', 'David Kristoff Corpuz', 'Christian Peter Dave D. Gatoc', 'Hanz Christian Lingatong', 'Ram Tomada']

// Each value names something the site actually does, not a slogan.
const VALUES = [
  { title: 'Checked before it is shown', body: 'An administrator reviews every new listing before boarders can see it. A listing that turns out to be wrong comes down the same way.' },
  { title: 'The rent, up front', body: 'Every listing carries its monthly rent, with the house rules and what is included beside it, so nothing has to be asked before deciding whether to visit.' },
  { title: 'Slots, counted', body: 'Landlords update their open rooms and slots as boarders move in or out, so a listing shows what is free now instead of last semester.' },
  { title: 'The landlord, directly', body: 'Boarders request a room, message the landlord or call the number on the listing. RoomEase takes no fee or payment, and the landlord decides.' },
]

const STEPS = {
  boarder: [
    ['Search', 'Browse approved boarding houses by location, budget and amenities, or explore the map.'],
    ['Compare & ask', 'Shortlist favorites, compare them side by side and message landlords with questions.'],
    ['Reserve', 'Send a request with your move-in date. You will be notified when the landlord approves.'],
  ],
  landlord: [
    ['List your house', 'Add photos, rooms, rent and a map pin. Our team reviews each listing for quality and safety.'],
    ['Get requests', 'Boarders find you, message you and send reservation requests with their move-in dates.'],
    ['Manage it all', 'Approve requests, update room availability and see how your listings perform.'],
  ],
}

// First and last name, so "David Kristoff Corpuz" is DC.
function initials(name) {
  const words = name.split(/\s+/).filter(Boolean)
  return (words[0][0] + words.at(-1)[0]).toUpperCase()
}

function Story({ openRooms, housesWithRooms }) {
  return (
    <section className="s-pad">
      <div className="container">
        <div className="row gy-5 gx-lg-5 align-items-center">
          <div className="col-lg-6">
            {/* Atmosphere only, so the photos are skipped by screen readers; the figure is read as text. */}
            <div className="about-collage">
              <div className="ac-back">
                <img src={photo('pages/about-story-1')} alt="" loading="lazy" />
              </div>
              <div className="frame ac-front">
                <img src={photo('pages/about-story-2')} alt="" loading="lazy" />
                <Dots style={{ top: '1.25rem', right: '1.25rem', width: '105px', height: '84px', ['--site-dot']: 'rgba(255,255,255,.85)' }} />
              </div>
              <div className="ac-card">
                <p className="stat-num small-num">16 of 19</p>
                <p className="mb-0">had visited or called a boarding house only to find no room free</p>
              </div>
            </div>
          </div>
          <div className="col-lg-6 position-relative">
            <Dots style={{ top: '-3rem', right: '2rem' }} />
            <Eyebrow>Why we built it</Eyebrow>
            <h2 className="s-title">No more wasted trips.</h2>
            <p className="lede-muted mt-4">
              Looking for a room in Baybay City usually means scrolling Facebook groups, asking friends, or walking street by street. When we surveyed nineteen people who had done it, most had found
              the rent missing from the post, and nearly all of them had made the trip, or the call, only to hear the rooms were already taken.
            </p>
            <p className="lede-muted">
              RoomEase puts that information in one place: what a room costs, what it includes, where it is, whether a slot is free, and how to reach the person who owns it.
            </p>
            <div className="row g-3 mt-2 mb-4">
              <div className="col-sm-6">
                <div className="fact-card">
                  <p className="display-font">11 of 19</p>
                  <p>found the rent missing or unclear in the post</p>
                </div>
              </div>
              {openRooms > 0 && (
                <div className="col-sm-6">
                  <div className="fact-card">
                    <p className="display-font">{openRooms} rooms</p>
                    <p>
                      available right now, in {housesWithRooms} boarding {housesWithRooms === 1 ? 'house' : 'houses'}
                    </p>
                  </div>
                </div>
              )}
            </div>
            <PillLink to="/rooms" arrow>
              Find a place to stay
            </PillLink>
          </div>
        </div>
      </div>
    </section>
  )
}

function VisionMission() {
  return (
    <section className="s-pad pt-0 position-relative">
      <Dots style={{ top: '-1rem', right: '12%' }} />
      <div className="container">
        <Eyebrow>Our purpose</Eyebrow>
        <h2 className="s-title" style={{ maxWidth: '44rem' }}>
          A boarding house search that respects your time.
        </h2>
        <p className="lede-muted mt-4" style={{ maxWidth: '44rem' }}>
          What we stand for, and the Baybay City we are building toward.
        </p>
        <div className="row g-4 mt-4">
          <div className="col-lg-6">
            <div className="round-card vm-card h-100">
              <h3 className="vm-heading">What we stand for</h3>
              <ol className="vm-list">
                {VALUES.map(({ title, body }, index) => (
                  <li key={title}>
                    <span className="vm-num">{String(index + 1).padStart(2, '0')}</span>
                    <div>
                      <h4>{title}</h4>
                      <p>{body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="round-card vm-card vm-quote h-100">
              <p className="eyebrow">Our vision</p>
              <blockquote>“A Baybay City where no one walks to a boarding house only to learn the rooms are gone.”</blockquote>
              <p>Where boarders can compare rooms honestly, and landlords can fill them without the guesswork.</p>
              <p className="eyebrow mt-4">Our mission</p>
              <p>
                To move the search for a boarding house in Baybay City out of scattered posts and word of mouth, into one place where landlords keep their listings current and boarders can see the
                rent, the rooms, the rules and the landlord’s number before they make the trip.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function StepWork() {
  const [audience, setAudience] = useState('boarder')
  const tabs = useSlidingIndicator(audience)
  return (
    <section id="how-it-works" className="s-pad pt-0 position-relative">
      <Dots style={{ top: '-1rem', left: '14%' }} />
      <div className="container">
        <div className="text-center mb-5">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="s-title">Three easy steps to your next room</h2>
          <div ref={tabs} className="pill-tabs mt-4" role="tablist" aria-label="Audience">
            {[
              ['boarder', 'For boarders'],
              ['landlord', 'For landlords'],
            ].map(([value, label]) => (
              <button key={value} type="button" role="tab" aria-selected={audience === value} className={audience === value ? 'on' : ''} onClick={() => setAudience(value)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <ol key={audience} className="row g-4 list-unstyled mb-0 step-work">
          {STEPS[audience].map(([title, body], index) => (
            <li key={title} className="col-md-4">
              <span className="step-num">{String(index + 1).padStart(2, '0')}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Team() {
  return (
    <section className="s-pad pt-0">
      <div className="container">
        <div className="text-center mx-auto mb-5" style={{ maxWidth: '40rem' }}>
          <Eyebrow>The team</Eyebrow>
          <h2 className="s-title">Who built it</h2>
          <p className="lede-muted mt-3">RoomEase is a capstone project by five students of the College of Information Technology, for ITE 303: System Analysis and Design.</p>
        </div>
        <ul className="team-grid">
          {TEAM.map((name) => (
            <li key={name} className="round-card">
              <span className="testi-avatar" aria-hidden="true">
                {initials(name)}
              </span>
              <p>{name}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default function About() {
  const { publicListings } = useData()
  const openRooms = publicListings.reduce((sum, listing) => sum + listing.availableRooms, 0)
  const housesWithRooms = publicListings.filter((listing) => listing.availableRooms > 0).length

  return (
    <div className="page-enter">
      <PageBanner
        current="About Us"
        title="About"
        accent="RoomEase"
        lede="A boarding house directory for Baybay City, built so a room can be compared before it is visited."
        image={photo('pages/about-header')}
      />
      <Story openRooms={openRooms} housesWithRooms={housesWithRooms} />
      <VisionMission />
      <StepWork />
      <Team />
      <WhyChoose />
      <CtaCard image={photo('pages/about-cta')} title="Find a room in Baybay City" body="Search by barangay, room type and budget, and see what is free before you go." />
    </div>
  )
}
