import { useEffect, useId, useRef } from 'react'
import { ArrowLeft, ArrowUpRight, Clock3, LockKeyhole, RotateCw, Search, Wrench } from 'lucide-react'
import Logo from '../components/ui/Logo'
import { BASE_PATH } from '../config/base'
import '../styles/error-page.css'

const errors = {
  403: {
    title: 'This page is private',
    message: 'You don’t have permission to open this page. Check that you’re using the right account.',
    icon: LockKeyhole,
  },
  404: {
    title: 'Page not found',
    message: 'We couldn’t find this address. The link may be out of date, or the page may have moved.',
    icon: Search,
  },
  500: {
    title: 'Something went wrong',
    message: 'RoomEase couldn’t load this page. Try again, or contact us if the problem continues.',
    icon: Wrench,
  },
  503: {
    title: 'Temporarily unavailable',
    message: 'RoomEase is unavailable right now. Please wait a few minutes and try again.',
    icon: Clock3,
  },
}

function WindowPane({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="42" height="55" rx="3" fill="#fffaf0" />
      <path d="M5 50V5h32v45" fill="#24446f" />
      <path d="M5 40V5h32V8z" fill="#4976af" />
      <path d="M21 5v46M5 23h32" stroke="#fffaf0" strokeWidth="3" />
      <rect x="-4" y="52" width="50" height="6" rx="2" fill="#d59464" />
    </g>
  )
}

function Palm({ transform }) {
  return (
    <g transform={transform}>
      <path d="M-4 2Q-36 101-8 204h19Q-24 111 4 2" fill="#a05d42" />
      <path d="M0 0Q-21 100 4 201" fill="none" stroke="#d88754" strokeWidth="6" />
      <path d="M0 0Q-90-19-96 51l25-18 3-14 2 10Q-40 15 0 5Q-72 34-40 95l15-37-6-15 8 10L0 5Q37 34 38 87Q71 43 0 0" fill="#16766f" />
      <path d="M0 3Q38-10 87 29Q76-28 7-6Q41-55 68-51Q23-75-1-7Q-31-77-85-39Q-47-42 0 3" fill="#3ba685" />
    </g>
  )
}

// A coastal boarding house. The map pin and street sign change with the error.
function HouseScene({ status, icon: Icon }) {
  const sky = useId()
  return (
    <svg className="error-scene" viewBox="0 0 600 475" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={sky}><circle cx="304" cy="246" r="217" /></clipPath>
      </defs>
      <g clipPath={`url(#${sky})`}>
        <path d="M70 10h460v450H70z" fill="var(--scene-sky)" />
        <circle cx="413" cy="133" r="56" fill="var(--scene-sun)" />
        <g fill="var(--scene-cloud)" className="error-cloud">
          <path d="M74 116h173q-2-13-26-13c-3-20-24-23-36-16-23-32-54-6-54 11q-47-6-57 18" />
          <path d="M369 155h158q-15-33-50-21-19-17-44 3-20-4-27 9-25-2-37 9" />
        </g>
        <path d="M34 264Q94 173 155 219T271 241Q400 229 449 204T586 219V349H34" fill="var(--scene-hill)" />
        <path d="M65 282h462v117H65z" fill="#6fc7cb" />
        <path d="M67 298h110m-78 13h19m355-16h44m-62 15h68" stroke="#dbf7ed" strokeWidth="4" strokeLinecap="round" />
      </g>
      <path d="M197 144q8-5 16 3 4-11 14-11m189-39q8-4 14 3 5-10 13-9m-57-9q5-4 10 2 3-7 9-7" fill="none" stroke="var(--scene-bird)" strokeLinecap="round" strokeWidth="3" />
      <Palm transform="translate(461 175) rotate(10)" />
      <Palm transform="translate(128 201) scale(-.82 .82)" />
      <ellipse cx="299" cy="389" rx="260" ry="45" fill="#7fc395" />
      <ellipse cx="303" cy="374" rx="204" ry="24" fill="#439677" />
      <path d="M287 374c67 25-104 27-76 73q75 20 170-3c-123-21 27-45-36-70" fill="#ffdda6" />
      <path d="M187 206h234v162H187" fill="#f4bc82" />
      <path d="M179 158h226l41 58H153z" fill="#346de1" />
      <path d="M155 215h289" stroke="#163d8e" strokeWidth="11" strokeLinecap="round" />
      <path d="M178 171h231m-240 13h250m-257 14h269" stroke="#558af1" strokeWidth="3" />
      {[225, 298].map((y) => <g key={y}>
        <WindowPane x={192} y={y} />
        <WindowPane x={370} y={y} />
      </g>)}
      <path d="M235 368V188l68-51 65 51v180" fill="#fff1d2" />
      <path d="M221 199l81-63 81 63" fill="none" stroke="#1d438b" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M221 193l81-63 81 63" fill="none" stroke="#3870e5" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="302" cy="182" r="11" fill="#456ca7" stroke="#e8b280" strokeWidth="5" />
      <WindowPane x={281} y={209} />
      <path d="M244 277v-34h116v34m-103 0v-34m15 34v-34m15 34v-34m15 34v-34m15 34v-34m15 34v-34m15 34v-34" fill="none" stroke="#37537b" strokeWidth="4" />
      <path d="M231 278h142" stroke="#2a55aa" strokeWidth="10" strokeLinecap="round" />
      <path d="M276 369v-48a26 26 0 1 1 52 0v48" fill="#194594" />
      <path d="M284 369v-47a18 18 0 1 1 36 0v47" fill="#346de1" />
      <circle cx="312" cy="343" r="3.5" fill="#ffd272" />
      <path d="M264 369h76m-84 8h92" stroke="#bd7755" strokeWidth="8" strokeLinecap="round" />
      <path d="M63 381q-4-44 41-29 3-54 48-35 25-32 53 18 27-14 43 42ZM372 376q8-47 42-35 3-48 40-21 23-33 47 3 36-1 35 49Z" fill="#1c846d" />
      <path d="M81 388q0-36 38-19 15-42 50 0 25-16 39 18ZM365 387q4-38 32-25 21-34 45-10 35-21 43 12 37-25 65 12Z" fill="#52ac78" />
      <path d="M434 314v103" stroke="#845345" strokeWidth="12" />
      <g transform="translate(362 318) rotate(-5)">
        <path d="M0 30 29 0h119q6 0 6 6v48q0 6-6 6H29z" fill="#17356b" stroke="#fff6d9" strokeWidth="5" />
        <text x="89" y="44" fill="#fff6d9" textAnchor="middle" fontSize="40" fontWeight="800" letterSpacing="4">{status}</text>
        <circle cx="21" cy="30" r="3" fill="#fff6d9" />
      </g>
      <g className="error-pin">
        <path d="M302 110C291 98 263 75 263 48a39 39 0 1 1 78 0c0 27-28 50-39 62Z" fill="#2258cd" stroke="#fff" strokeWidth="5" />
        <Icon x={284} y={30} width={36} height={36} color="white" strokeWidth={2.4} />
      </g>
    </svg>
  )
}

export default function ErrorPage({ status = 500, role, embedded = false, action, message, heading }) {
  const headingRef = useRef(null)
  const titleId = useId()
  const { title, message: description, icon } = errors[status] ?? errors[500]
  const Container = embedded ? 'section' : 'main'
  const dashboard = role === 'boarder' || role === 'landlord'
  const home = dashboard ? BASE_PATH + role : BASE_PATH
  const homeLabel = dashboard ? 'Back to dashboard' : 'Back home'
  const retry = status >= 500
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    if (!embedded) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [status, embedded])

  return (
    <Container className={`error-page${embedded ? ' error-embedded' : ''}`} aria-labelledby={titleId}>
      {!embedded && (
        <div className="error-header">
          <a href={BASE_PATH} aria-label="RoomEase home"><Logo tone="brand" /></a>
          <a href={BASE_PATH + 'contact'}>Contact us <ArrowUpRight size={17} aria-hidden="true" /></a>
        </div>
      )}
      <div className="error-layout">
        <HouseScene status={status} icon={icon} />
        <div className="error-copy">
          <p className="error-code">Error {status}</p>
          <h1 ref={headingRef} id={titleId} tabIndex={-1}>{heading ?? title}</h1>
          <p className="error-message">{message ?? description}</p>
          {action ?? <div className="error-actions">
            {retry ? (
              <button type="button" onClick={() => window.location.reload()}><RotateCw size={18} aria-hidden="true" />Try again</button>
            ) : (
              <a href={home}><ArrowLeft size={18} aria-hidden="true" />{homeLabel}</a>
            )}
            {retry ? (
              <a href={home}>{homeLabel}</a>
            ) : role === 'landlord' ? (
              <a href={BASE_PATH + 'landlord/listings'}>My listings</a>
            ) : (
              <a href={BASE_PATH + (role === 'boarder' ? 'boarder/browse' : 'rooms')}>Browse rooms</a>
            )}
          </div>}
        </div>
      </div>
    </Container>
  )
}
