import { useLayoutEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../../hooks/useMotion'
import { easeMouseWheel } from '../../hooks/smoothWheel'

export default function useListingScroll(listingId, sectionLinks) {
  const rootRef = useRef(null)
  const [currentSection, setCurrentSection] = useState(sectionLinks[0].id)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!listingId || !root) return undefined
    const nav = root.querySelector('.room-details-nav')
    const header = root.closest('.listing-site')?.querySelector('.site-header, .topbar')
    const sections = sectionLinks.map(({ id }) => root.querySelector(`#${id}`)).filter(Boolean)
    let frame = 0
    let navBottom = 0

    function highlightSection() {
      frame = 0
      const current = sections.findLast((section) => section.getBoundingClientRect().top <= navBottom + 24)
      setCurrentSection(current?.id ?? sectionLinks[0].id)
    }

    function updateOffsets() {
      const top = header?.offsetHeight ?? 0
      const navHeight = nav.offsetHeight
      navBottom = top + navHeight
      root.style.setProperty('--listing-sticky-top', `${top}px`)
      root.style.setProperty('--listing-nav-height', `${navHeight}px`)
      onScroll()
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(highlightSection)
    }

    updateOffsets()
    const sizing = new ResizeObserver(updateOffsets)
    sizing.observe(nav)
    if (header) sizing.observe(header)
    window.addEventListener('scroll', onScroll, { passive: true })
    // PublicLayout already handles the wheel for the entire public page.
    const stopWheel = root.closest('.landing') ? null : easeMouseWheel(root)

    // Only animate sections that enter from below. Visible content and deep links stay readable.
    const reveal = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        reveal.unobserve(entry.target)
        if (prefersReducedMotion()) continue
        entry.target.animate(
          [{ opacity: 0.68, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        )
      }
    }, { threshold: 0.08 })
    for (const section of root.querySelectorAll('.room-details-section, .room-details-stat, #reviews')) {
      if (section.getBoundingClientRect().top > window.innerHeight) reveal.observe(section)
    }

    return () => {
      stopWheel?.()
      cancelAnimationFrame(frame)
      sizing.disconnect()
      reveal.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [listingId, sectionLinks])

  return { rootRef, currentSection }
}
