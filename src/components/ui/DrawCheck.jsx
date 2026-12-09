// A check mark (optionally inside a ring) that draws itself when it appears. Both strokes use
// pathLength="1", so the stylesheet's dash animation (see .draw-ring / .draw-tick) fits any size.
export default function DrawCheck({ size = 16, ring = false, className = '' }) {
  return (
    <svg className={`draw-check ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ring && <circle className="draw-ring" cx="12" cy="12" r="10" pathLength="1" />}
      <path className={`draw-tick ${ring ? 'after-ring' : ''}`} d={ring ? 'm9 12 2 2 4-4' : 'M20 6 9 17l-5-5'} pathLength="1" />
    </svg>
  )
}
