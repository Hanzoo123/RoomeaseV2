// The RoomEase logo (from the "RoomEase — Logo" Figma file): a house, a divider and the name.
//
// Both pieces are SVG files used as a mask (see .brand-logo in styles/site.css), so they take the
// colour of the place they sit in instead of a fixed green:
//   tone="light"  white, for the dark sidebar, the footer and the banner photo
//   tone="brand"  the page's accent colour, for light backgrounds
//
// The size comes from the CSS (--logo-h, 40px unless a stylesheet says otherwise); pass a number
// of pixels to override it for one logo.

const sizeStyle = (height) => (height ? { '--logo-h': `${height}px` } : undefined)

// The house on its own, for small spots next to text. Decorative: the words beside it name it.
export function LogoMark({ size, className = '', tone = 'light' }) {
  return <span aria-hidden="true" className={`brand-mark tone-${tone} ${className}`} style={sizeStyle(size)} />
}

// The full logo: house, divider and "Roomease".
export default function Logo({ height, tone = 'light', className = '' }) {
  return <span role="img" aria-label="RoomEase" className={`brand-logo tone-${tone} ${className}`} style={sizeStyle(height)} />
}
