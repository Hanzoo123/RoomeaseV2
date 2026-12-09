import { useData } from '../../context/DataContext'
import { CtaCard, Gallery, ServiceCards, WhyChoose } from '../../components/site/Sections'
import { PageBanner, photo } from '../../components/site/SiteParts'

// Everything RoomEase does for boarders and landlords, laid out like the template's Services page.
export default function Services() {
  const { publicListings, listingsReady } = useData()

  return (
    <div className="page-enter">
      <PageBanner
        current="Services"
        title="Our"
        accent="Services"
        lede="Search, compare, ask and reserve for boarders. Listings, requests and analytics for landlords. All free, all in one place."
        image={photo('room-types/double-sharing')}
      />
      <section className="s-pad">
        <div className="container">
          <ServiceCards count={6} />
        </div>
      </section>
      <WhyChoose />
      <Gallery listings={publicListings} ready={listingsReady} />
      <CtaCard />
    </div>
  )
}
