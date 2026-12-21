import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator'
import { ArrowLink, PageBanner, PillLink, photo } from '../../components/site/SiteParts'
import '../../styles/info.css'

const TEAM = ['James Andrew P. Angcay', 'David Kristoff Corpuz', 'Christian Peter Dave D. Gatoc', 'Hanz Christian Lingatong', 'Ram Tomada']

const STEPS = {
  boarder: [
    ['Check availability', 'Filter by area, budget and room type. Look for open beds and confirm availability before you travel.'],
    ['Plan a visit', 'Ask the landlord about deposits, utilities and house rules. Arrange a time to see the room.'],
    ['Send a request', 'Choose a move-in date and wait for landlord approval. Arrange payments directly with the landlord.'],
  ],
  landlord: [
    ['Submit a listing', 'Add photos, room details, rent and a map pin. An administrator reviews new listings before publication.'],
    ['Respond to boarders', 'Answer questions, arrange visits and review the requested move-in dates.'],
    ['Keep rooms current', 'Confirm move-ins and move-outs. Update monthly rent and open beds when things change.'],
  ],
}

function HowItWorks() {
  const { user } = useAuth()
  const [audience, setAudience] = useState(user?.role === 'landlord' ? 'landlord' : 'boarder')
  const tabs = useSlidingIndicator(audience)

  function navigateTabs(event) {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const first = event.key === 'Home' || (event.key !== 'End' && audience === 'landlord')
    tabs.current.querySelectorAll('button')[first ? 0 : 1].focus()
  }

  return (
    <section id="how-it-works">
      <div className="info-heading reveal">
        <h2>How it works</h2>
        <div ref={tabs} className="pill-tabs" role="tablist" aria-label="How it works" onKeyDown={navigateTabs}>
          {Object.keys(STEPS).map((role) => (
            <button key={role} type="button" id={`tab-${role}`} role="tab" aria-controls={`steps-${role}`}
              tabIndex={audience === role ? 0 : -1} aria-selected={audience === role} className={audience === role ? 'on' : ''}
              onFocus={() => setAudience(role)} onClick={() => setAudience(role)}>
              For {role}s
            </button>
          ))}
        </div>
      </div>
      {Object.entries(STEPS).map(([role, steps]) => (
        <div key={role} role="tabpanel" id={`steps-${role}`} aria-labelledby={`tab-${role}`} hidden={role !== audience} tabIndex={0}>
          <ol className="info-steps reveal-stagger">
            {steps.map(([title, body], i) => (
              <li key={title}>
                <span aria-hidden="true">{i + 1}</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  )
}

export default function About() {
  return (
    <>
      <PageBanner
        current="About us"
        title="About"
        accent="RoomEase"
        lede="A local directory connecting boarders and landlords in Baybay City, Leyte."
        image={photo('pages/about-header')}
      />
      <div className="ui-wrap info-page">
        <section className="info-split reveal-stagger">
          <div>
            <h2>Before you make the trip</h2>
            <p>A room near VSU might save you a morning commute. A place in Poblacion might put you closer to work. Either way, you need to know what’s open and what you’ll pay.</p>
            <p>We built RoomEase so you can check rent, compare houses and ask the landlord questions before heading out for a visit.</p>
            <PillLink to="/rooms?available=1#room-results" arrow>Find an open room</PillLink>
          </div>
          <img className="reveal-photo" src={photo('home/baybay')} alt="" loading="lazy" />
        </section>
        <HowItWorks />
        <section className="info-panel reveal">
          <img className="reveal-photo" src={photo('pages/about-story-2')} alt="" loading="lazy" />
          <div>
            <h2>What listing approval means</h2>
            <p>RoomEase administrators review new listings before they appear in the directory. Landlords provide the photos, prices, house rules and availability.</p>
            <p>If a listing looks inaccurate, send us the house name and the details you’d like us to check.</p>
            <ArrowLink to="/contact">Contact the team</ArrowLink>
          </div>
        </section>
        <section>
          <h2 className="reveal">The RoomEase team</h2>
          <ul className="info-team reveal-stagger">
            {TEAM.map((name) => {
              const words = name.split(' ')
              return (
                <li key={name}>
                  <span aria-hidden="true">{words[0][0]}{words.at(-1)[0]}</span>
                  {name}
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </>
  )
}
