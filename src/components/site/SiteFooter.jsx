import { Link } from 'react-router-dom'
import { Mail, MapPin } from 'lucide-react'
import { LogoMark } from '../ui/Logo'

const YEAR = new Date().getFullYear()

const QUICK_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/rooms', label: 'Find a place to stay' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About us' },
  { to: '/contact', label: 'Contact us' },
]

const SITE_LINKS = [
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms & Conditions' },
  { to: '/signup', label: 'Create an account' },
  { to: '/login', label: 'Sign in' },
  { to: '/signup', label: 'List your property', state: { role: 'landlord' } },
]

function FooterLinks({ links }) {
  return (
    <ul className="links">
      {links.map(({ to, label, state }) => (
        <li key={label}>
          <Link viewTransition to={to} state={state}>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container pt-5">
        <div className="row gy-5 gx-lg-5 pt-lg-4">
          <div className="col-lg-4">
            <Link viewTransition to="/" className="site-logo mb-4" aria-label="RoomEase home">
              <LogoMark size={36} tone="light" />
              <span className="word">RoomEase</span>
            </Link>
            <p className="mb-3" style={{ maxWidth: '22rem', lineHeight: 1.8 }}>
              The boarding house directory for Baybay City. Compare rooms, read reviews from real boarders and reserve online, free for boarders.
            </p>
          </div>
          <div className="col-6 col-lg-2">
            <h2>Quick Links</h2>
            <FooterLinks links={QUICK_LINKS} />
          </div>
          <div className="col-6 col-lg-3">
            <h2>Site Links</h2>
            <FooterLinks links={SITE_LINKS} />
          </div>
          <div className="col-lg-3">
            <h2>Stay with us</h2>
            <ul>
              <li className="contact-row">
                <MapPin size={18} className="icon-soft mt-1" aria-hidden="true" />
                Baybay City, Leyte, Philippines
              </li>
              <li className="contact-row">
                <Mail size={18} className="icon-soft mt-1" aria-hidden="true" />
                <a href="mailto:hello@roomease.ph">hello@roomease.ph</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="legal">© {YEAR} RoomEase. All rights reserved.</div>
      </div>
    </footer>
  )
}
