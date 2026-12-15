import { useLayoutEffect, useRef } from 'react'

// Gives a row of tabs one pill that slides to whichever tab is selected, instead of each tab
// switching its own background on and off. Put the returned ref on the element that wraps the tabs
// (it needs `position: relative`, see .tabs-wrap and .pill-tabs); each tab is a [role="tab"].
//
// The pill is the wrapper's ::before. This hook only measures the selected tab and writes
// --slide-x/-y/-w/-h on the wrapper; the stylesheet draws and animates it. The data attributes are
// the switches: `data-slider` once there is a measurement (until then the tabs paint their own
// selected background, so nothing is ever invisible), `data-slider-ready` once the first placement
// has been painted, so the pill appears in place instead of sliding in from the corner.
// Data attributes rather than classes, because React would wipe classes it didn't set.
export function useSlidingIndicator(selected, selector = '[role="tab"]', attribute = 'aria-selected') {
  const wrap = useRef(null)

  useLayoutEffect(() => {
    const root = wrap.current
    if (!root) return undefined

    const place = () => {
      const tab = root.querySelector(`${selector}[${attribute}="true"]`)
      const box = tab?.getBoundingClientRect()
      if (!box || box.width === 0) return
      const outer = root.getBoundingClientRect()
      // The wrapper can scroll sideways (many tabs on a phone); the pill scrolls with the tabs.
      root.style.setProperty('--slide-x', `${box.left - outer.left + root.scrollLeft - root.clientLeft}px`)
      root.style.setProperty('--slide-y', `${box.top - outer.top + root.scrollTop - root.clientTop}px`)
      root.style.setProperty('--slide-w', `${box.width}px`)
      root.style.setProperty('--slide-h', `${box.height}px`)
      root.dataset.slider = ''
    }

    place()
    const frame = requestAnimationFrame(() => {
      root.dataset.sliderReady = ''
    })
    // Tabs change size when a count changes or the font finishes loading.
    const resize = new ResizeObserver(place)
    resize.observe(root)
    root.querySelectorAll(selector).forEach((tab) => resize.observe(tab))
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
    }
  }, [selected, selector, attribute])

  return wrap
}
