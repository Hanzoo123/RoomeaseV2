import { Link } from 'react-router-dom'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { publicUrl } from '../../config/base'
import { useBannerParallax } from '../../hooks/useMotion'

// A photo from public/images, e.g. photo('pages/about-header') or photo('room-types/single-room').
export const photo = (name) => publicUrl(`images/${name}.webp`)

export function ArrowLink({ to, state, children, className = '', ...rest }) {
  return (
    <Link viewTransition to={to} state={state} className={`arrow-link ${className}`} {...rest}>
      {children}
      <ArrowRight size={16} aria-hidden="true" />
    </Link>
  )
}

// A pill button that is a router link. variant: primary | light | outline | ghost.
export function PillLink({ to, state, variant = 'primary', small = false, arrow = false, children, className = '', ...rest }) {
  return (
    <Link viewTransition to={to} state={state} className={`pill pill-${variant} ${small ? 'pill-sm' : ''} ${arrow ? 'has-arrow' : ''} ${className}`} {...rest}>
      {children}
      {arrow && <ArrowRight size={16} aria-hidden="true" />}
    </Link>
  )
}

export function BannerPhoto({ image, dayNight = false }) {
  return (
    <>
      {image && (
        <div className={dayNight ? 'hero-image day-night' : 'hero-image'}>
          <img src={image} alt="" fetchPriority="high" decoding="async" />
          {dayNight && <img className="night" src={image} alt="" decoding="async" />}
        </div>
      )}
      <div className="shade" />
    </>
  )
}

// Photo banner at the top of an inner page: breadcrumb, title with italic emphasis, lede.
export function PageBanner({ current, title, accent, lede, image, dayNight = false, children }) {
  const banner = useBannerParallax()
  return (
    <header ref={banner} className="site-banner">
      <BannerPhoto image={image} dayNight={dayNight} />
      <div className="ui-wrap body">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link viewTransition to="/">Home</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span className="current" aria-current="page">
            {current}
          </span>
        </nav>
        <h1>
          <span className="line-mask">
            <span className="line-rise">
              {title}
              {accent && <> <em>{accent}</em></>}
            </span>
          </span>
        </h1>
        {lede && <p className="lede">{lede}</p>}
        {children}
      </div>
    </header>
  )
}
