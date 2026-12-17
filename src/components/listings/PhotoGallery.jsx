import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Expand, X, ZoomIn, ZoomOut } from 'lucide-react'
import { publicUrl } from '../../config/base'
import { ROOM_TYPE_INFO } from '../../data/mockData'
import { useSitePaths } from '../../context/SitePaths'
import { useRoomPhotoTransition } from '../../hooks/useMotion'
import HouseArt from '../illustrations/HouseArt'
import RoomArt from '../illustrations/RoomArt'
import { toneOf } from '../illustrations/tone'

const OTHER_ROOM = { single: 'desk', desk: 'single', bunk: 'single' }

// Only the dashboard detail pages opt into a labeled room-type sample.
function slidesFor(listing, sampleType) {
  if (listing.photos?.length) return listing.photos.map((src, index) => ({ key: `photo-${index}`, src, label: `Photo ${index + 1}` }))
  if (sampleType && listing.photo) return [{ key: 'cover', src: listing.photo, label: 'Photo 1' }]
  const sample = ROOM_TYPE_INFO[sampleType]?.photo
  if (sample) return [{ key: 'sample', src: publicUrl(sample), label: 'Sample photo', sample: true }]
  const tone = toneOf(listing)
  return [
    { key: 'room', art: 'room', variant: listing.art.room, tone, label: 'Room' },
    { key: 'house', art: 'house', variant: listing.art.house, tone, label: 'Outside view' },
    { key: 'room-alt', art: 'room', variant: OTHER_ROOM[listing.art.room] ?? 'single', tone, label: 'Another room' },
  ]
}

function Slide({ slide, alt, fit = 'cover' }) {
  if (slide.src) return <img src={slide.src} alt={alt} className="tw:w-full tw:h-full" style={{ objectFit: fit }} draggable="false" />
  const Illustration = slide.art === 'room' ? RoomArt : HouseArt
  return <Illustration variant={slide.variant} tone={slide.tone} className="tw:w-full tw:h-full tw:block" preserveAspectRatio={fit === 'contain' ? 'xMidYMid meet' : undefined} />
}

// Swipe left/right on touch screens.
function useSwipe(onPrev, onNext) {
  const start = useRef(null)
  return {
    onTouchStart: (event) => {
      const touch = event.touches[0]
      start.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
    },
    onTouchEnd: (event) => {
      const point = start.current
      start.current = null
      if (!point || event.touches.length > 0) return
      const touch = event.changedTouches[0]
      const x = touch.clientX - point.x
      if (Math.abs(x) < 40 || Math.abs(x) <= Math.abs(touch.clientY - point.y)) return
      if (event.cancelable) event.preventDefault()
      if (x > 0) onPrev()
      else onNext()
    },
    onTouchCancel: () => { start.current = null },
  }
}

function Controls({ onPrev, onNext }) {
  return (
    <>
      <button className="ui-gallery-back" type="button" onClick={onPrev}>
        <ChevronLeft size={23} aria-hidden="true" />
        <span className="tw:sr-only">Previous photo</span>
      </button>
      <button className="ui-gallery-next" type="button" onClick={onNext}>
        <ChevronRight size={23} aria-hidden="true" />
        <span className="tw:sr-only">Next photo</span>
      </button>
    </>
  )
}

function Lightbox({ slides, index, setIndex, title, onClose }) {
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const viewportRef = useRef(null)
  const stripRef = useRef(null)
  const drag = useRef(null)
  const [zoomed, setZoomed] = useState(false)
  const slide = slides[index]
  const multiple = slides.length > 1

  function select(position) {
    setZoomed(false)
    setIndex(position)
  }

  const prev = () => select((index - 1 + slides.length) % slides.length)
  const next = () => select((index + 1) % slides.length)
  const swipe = useSwipe(prev, next)

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    closeRef.current.focus({ preventScroll: true })
    return () => dialog.close()
  }, [])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!zoomed) {
      viewport.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      return undefined
    }
    // Center once the zoomed image has actually expanded, including just after a photo change.
    const resize = new ResizeObserver(() => {
      const width = viewport.scrollWidth - viewport.clientWidth
      const height = viewport.scrollHeight - viewport.clientHeight
      if (width <= 0 || height <= 0) return
      viewport.scrollTo({ left: width / 2, top: height / 2, behavior: 'instant' })
      resize.disconnect()
    })
    resize.observe(viewport.firstElementChild)
    return () => resize.disconnect()
  }, [zoomed, index])

  useLayoutEffect(() => {
    const strip = stripRef.current
    const thumbnail = strip?.children[index]
    if (thumbnail) strip.scrollLeft = thumbnail.offsetLeft + (thumbnail.offsetWidth - strip.clientWidth) / 2
  }, [index])

  function close() {
    dialogRef.current.close()
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="photo-viewer"
      aria-label={`${title} photos`}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onKeyDown={(event) => {
        if (zoomed || !multiple || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
        event.preventDefault()
        if (event.key === 'ArrowLeft') prev()
        else next()
      }}
    >
      <div className="photo-viewer-header">
        <div className="photo-viewer-title">
          <p className="tw:font-semibold tw:mb-0">{title}</p>
          <p className="photo-viewer-caption ui-small tw:mb-0" aria-live="polite">{slide.sample ? 'Sample photo' : `${slide.src ? 'Photo ' : 'Illustration · ' + slide.label + ' · '}${index + 1} / ${slides.length}`}</p>
        </div>
        <div className="tw:flex tw:shrink-0 tw:gap-2">
          <button type="button" className="photo-viewer-control" onClick={() => setZoomed(!zoomed)} aria-label={zoomed ? 'Fit image' : 'Zoom in'} title={zoomed ? 'Fit image' : 'Zoom in'}>
            {zoomed ? <ZoomOut size={20} aria-hidden="true" /> : <ZoomIn size={20} aria-hidden="true" />}
          </button>
          <button ref={closeRef} type="button" className="photo-viewer-control" onClick={close} aria-label="Close photos" title="Close photos">
            <X size={22} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="photo-viewer-stage">
        <div
          ref={viewportRef}
          className="photo-viewer-viewport"
          data-zoomed={zoomed || undefined}
          tabIndex={zoomed ? 0 : undefined}
          role="region"
          aria-label={zoomed ? 'Zoomed image. Scroll to pan.' : 'Current image'}
          {...(!zoomed && multiple ? swipe : {})}
          onPointerDown={(event) => {
            if (!zoomed || event.pointerType !== 'mouse' || event.button !== 0) return
            const viewport = event.currentTarget
            drag.current = { x: event.clientX + viewport.scrollLeft, y: event.clientY + viewport.scrollTop }
            viewport.setPointerCapture(event.pointerId)
          }}
          onPointerMove={(event) => {
            if (!drag.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return
            event.currentTarget.scrollLeft = drag.current.x - event.clientX
            event.currentTarget.scrollTop = drag.current.y - event.clientY
          }}
          onLostPointerCapture={() => { drag.current = null }}
        >
          <div className="photo-viewer-image" key={slide.key}>
            <Slide slide={slide} alt={`${title}: ${slide.label}`} fit="contain" />
          </div>
        </div>
        {multiple && (
          <>
            <button type="button" className="photo-viewer-control photo-viewer-prev" onClick={prev} aria-label="Previous photo">
              <ChevronLeft size={24} aria-hidden="true" />
            </button>
            <button type="button" className="photo-viewer-control photo-viewer-next" onClick={next} aria-label="Next photo">
              <ChevronRight size={24} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {multiple && (
        <div ref={stripRef} className="photo-viewer-thumbnails" role="group" aria-label="Photo thumbnails">
          {slides.map((item, position) => (
            <button key={item.key} type="button" onClick={() => select(position)} aria-label={`Show ${item.label.toLowerCase()}`} aria-current={position === index ? 'true' : undefined}>
              <Slide slide={item} alt="" />
            </button>
          ))}
        </div>
      )}
    </dialog>
  )
}

// React photo carousel, with thumbnails and a full-screen view.
export default function PhotoGallery({ listing, layout, sampleType }) {
  const slides = slidesFor(listing, sampleType)
  const paths = useSitePaths()
  const photoTransition = useRoomPhotoTransition(paths.room(listing.id))
  const [index, setIndex] = useState(0)
  const [previewIndex, setPreviewIndex] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const active = Math.min(index, slides.length - 1)

  const prev = () => setIndex((active - 1 + slides.length) % slides.length)
  const next = () => setIndex((active + 1) % slides.length)
  const swipe = useSwipe(prev, next)

  const wide = layout === 'wide' && slides.length > 1
  const sideSlides = wide ? slides.map((slide, position) => ({ slide, position })).filter(({ position }) => position !== active).slice(0, 2) : []
  const opener = useRef(null)
  function openPhotos(event, position = active) {
    opener.current = { button: event.currentTarget, scrollY: window.scrollY }
    if (wide) setPreviewIndex(position)
    setExpanded(true)
  }
  function closePhotos() {
    setExpanded(false)
    const { button, scrollY } = opener.current
    button.focus({ preventScroll: true })
    if (window.scrollY !== scrollY) window.scrollTo({ top: scrollY, behavior: 'instant' })
  }

  return (
    <div className={layout === 'wide' ? 'listing-gallery' : undefined}>
      <div className={layout === 'wide' ? `listing-gallery-frame${wide ? ' listing-gallery-grid' : ''}` : undefined}>
        <div
          className="ui-gallery slide tw:rounded-2xl tw:overflow-hidden tw:relative"
          aria-roledescription="carousel"
          aria-label={`${listing.name} photos`}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') prev()
            if (event.key === 'ArrowRight') next()
          }}
          {...swipe}
        >
          {slides.length > 1 && (
            <div className="ui-gallery-picker tw:mb-2">
              {slides.map((slide, position) => (
                <button
                  key={slide.key}
                  type="button"
                  className={position === active ? 'active' : ''}
                  aria-current={position === active}
                  aria-label={`Show ${slide.label.toLowerCase()}`}
                  onClick={() => setIndex(position)}
                />
              ))}
            </div>
          )}
          <div className="ui-gallery-viewport">
            <div className="ui-gallery-slide active" aria-roledescription="slide" aria-label={`${active + 1} of ${slides.length}`}>
              <button
                type="button"
                className="gallery-opener ui-media ui-wide"
                style={photoTransition}
                aria-label={slides[active].sample ? 'Enlarge sample photo' : `Enlarge photo ${active + 1} of ${slides.length}`}
                aria-haspopup="dialog"
                onClick={openPhotos}
              >
                <Slide key={slides[active].key} slide={slides[active]} alt={`${listing.name}: ${slides[active].label}`} />
              </button>
            </div>
          </div>
          {slides.length > 1 && <Controls onPrev={prev} onNext={next} />}
          <span className="ui-tag tw:pointer-events-none ui-solid-dark tw:absolute tw:top-0 tw:start-0 tw:m-4 tw:z-3">
            {slides[active].sample ? 'Sample photo' : <>{!slides[active].src && 'Illustration · '}{active + 1} / {slides.length}</>}
          </span>
          <button type="button" className="gallery-expand" aria-haspopup="dialog" aria-label="Open gallery" onClick={openPhotos}>
            <Expand size={18} aria-hidden="true" />
          </button>
        </div>

        {wide && (
          <div className="listing-gallery-previews">
            {sideSlides.map(({ slide, position }) => (
              <button type="button" key={slide.key} className="gallery-opener" aria-haspopup="dialog" onClick={(event) => openPhotos(event, position)} aria-label={`View ${slide.label.toLowerCase()}`}>
                <Slide slide={slide} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>

      {slides.length > 1 && (
        <div className={`tw:flex tw:gap-2 tw:mt-4 tw:overflow-x-auto tw:pb-1 ${wide ? 'tw:lg:hidden' : ''}`}>
          {slides.map((slide, position) => (
            <button
              key={slide.key}
              type="button"
              onClick={() => setIndex(position)}
              aria-label={`Show ${slide.label.toLowerCase()}`}
              aria-pressed={position === active}
              className={`gallery-thumbnail ui-button tw:block tw:p-0 tw:border-2 tw:rounded-xl tw:overflow-hidden tw:shrink-0 ${position === active ? 'tw:border-accent' : 'border-transparent tw:opacity-75'}`}
            >
              <div className="ui-media">
                <Slide slide={slide} alt="" />
              </div>
            </button>
          ))}
        </div>
      )}

      {expanded && <Lightbox slides={slides} index={wide ? Math.min(previewIndex, slides.length - 1) : active} setIndex={wide ? setPreviewIndex : setIndex} title={listing.name} onClose={closePhotos} />}
    </div>
  )
}
