import { Link } from 'react-router-dom'
import { Mail, MapPin } from 'lucide-react'
import Logo from '../ui/Logo'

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
      <div className="ui-wrap tw:pt-12">
        <div className="ui-grid tw:[--gy:3rem] tw:lg:[--gx:3rem] tw:lg:pt-6 reveal-stagger">
          <div className="tw:lg:w-1/3">
            <Link viewTransition to="/" className="site-logo tw:mb-6" aria-label="RoomEase home">
              <Logo tone="light" />
            </Link>
            <p className="tw:mb-4" style={{ maxWidth: '22rem', lineHeight: 1.8 }}>
              Find boarding houses in Baybay City, compare monthly rent and contact landlords for free.
            </p>
          </div>
          <div className="tw:w-1/2 tw:lg:w-1/6">
            <h2>Explore</h2>
            <FooterLinks links={QUICK_LINKS} />
          </div>
          <div className="tw:w-1/2 tw:lg:w-1/4">
            <h2>Account & policies</h2>
            <FooterLinks links={SITE_LINKS} />
          </div>
          <div className="tw:lg:w-1/4">
            <h2>Contact</h2>
            <ul>
              <li className="contact-row">
                <MapPin size={18} className="icon-soft tw:mt-1" aria-hidden="true" />
                Baybay City, Leyte, Philippines
              </li>
              <li className="contact-row">
                <Mail size={18} className="icon-soft tw:mt-1" aria-hidden="true" />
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
