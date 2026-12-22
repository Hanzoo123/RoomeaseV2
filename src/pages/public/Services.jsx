import { Link } from 'react-router-dom'
import { CalendarCheck, ChevronRight, MapPin, MessagesSquare } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { formatPeso, ROOM_TYPES } from '../../data/mockData'
import { homeInventory } from '../../data/homeInventory'
import { ArrowLink, PageBanner, PillLink, photo } from '../../components/site/SiteParts'
import '../../styles/info.css'

function priceLabel(room, ready) {
  if (!ready) return 'View listings'
  if (!room) return 'No open beds'
  return room.rent > 0 ? `From ${formatPeso(room.rent)}/mo` : 'View rooms'
}

function RoomGuide() {
  const { publicListings, ratingOf, listingsReady, listingsError } = useData()
  const ready = listingsReady && !listingsError
  const { types } = homeInventory(publicListings, ratingOf)

  return (
    <section id="room-types" className="info-split reveal-stagger">
      <img className="reveal-photo" src={photo('home/double-sharing')} alt="" loading="lazy" />
      <div>
        <h2>Compare room types</h2>
        <p>Starting rents reflect rooms with open beds. Ask the landlord whether the price covers one bed or the entire room.</p>
        <div>
          {ROOM_TYPES.map((type) => {
            const available = ready && types.find((entry) => entry.name === type)
            const path = `/rooms?roomType=${encodeURIComponent(type)}&sort=price-asc${available ? '&available=1' : ''}#room-results`
            return (
              <Link key={type} className="info-type" viewTransition to={path}>
                <strong>{type}</strong>
                <span>{priceLabel(available, ready)}</span>
                <ChevronRight size={18} aria-hidden="true" />
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default function Services() {
  const { user } = useAuth()

  return (
    <>
      <PageBanner
        current="Services"
        title="RoomEase"
        accent="services"
        lede="Find a boarding house in Baybay City, ask about a room and request a move-in date. It’s free for boarders."
        image={photo('pages/about-cta')}
      />
      <div className="ui-wrap info-page">
        <section>
          <h2 className="reveal">How to find a room</h2>
          <ol className="info-steps reveal-stagger">
            <li>
              <MapPin aria-hidden="true" />
              <h3>Choose an area</h3>
              <p>Start near VSU or the city center. Use the map to check how far each house is from campus.</p>
              <ArrowLink to="/rooms?view=map#room-results">Explore the map</ArrowLink>
            </li>
            <li>
              <MessagesSquare aria-hidden="true" />
              <h3>Compare and ask</h3>
              <p>Compare up to three houses, read boarder reviews and message the landlord about bills or a visit.</p>
              <ArrowLink to="/rooms?available=1#room-results">See available houses</ArrowLink>
            </li>
            <li>
              <CalendarCheck aria-hidden="true" />
              <h3>Request a room</h3>
              <p>Sign in as a boarder, choose a room and send your move-in date. The landlord approves or declines your request.</p>
              {!user && <ArrowLink to="/signup" state={{ role: 'boarder' }}>Create a boarder account</ArrowLink>}
              {user?.role === 'boarder' && <ArrowLink to="/boarder/reservations">View my requests</ArrowLink>}
              {user?.role === 'landlord' && <ArrowLink to="/landlord/reservations">Review requests</ArrowLink>}
            </li>
          </ol>
        </section>
        <RoomGuide />
        <section className="info-panel reveal">
          <div>
            <h2>For landlords</h2>
            <p>Add your rooms, photos, rent and house rules. Once an administrator approves your listing, boarders can find it in search.</p>
            <p>Use your dashboard to update open beds, reply to messages, manage requests and track listing views.</p>
            {!user && <PillLink to="/signup" state={{ role: 'landlord' }} arrow>List your property</PillLink>}
            {user?.role === 'landlord' && <PillLink to="/landlord/listings" arrow>Manage listings</PillLink>}
            {user?.role === 'boarder' && <ArrowLink to="/contact">Ask about listing a property</ArrowLink>}
          </div>
          <img className="reveal-photo" src={photo('pages/about-story-1')} alt="" loading="lazy" />
        </section>
      </div>
    </>
  )
}
