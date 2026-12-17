import { useAuth } from '../../context/AuthContext'

// Google's "G", in Google's colors (as on Google's own sign-in buttons).
function GoogleLogo({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A11.9 11.9 0 0 1 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  )
}

// "Continue with Google", under an "or" line. Shown only when the server has it set up
// (ROOMEASE_GOOGLE_CLIENT_ID and _SECRET in .env). role: for a new account; next: the page
// to open afterwards.
export default function GoogleButton({ role, remember = true, next }) {
  const { googleSignIn, googleStartUrl } = useAuth()
  if (!googleSignIn) return null
  return (
    <>
      <div className="tw:flex tw:items-center tw:gap-4 ui-small tw:text-muted tw:my-4" aria-hidden="true">
        <hr className="tw:grow tw:my-0" />
        or
        <hr className="tw:grow tw:my-0" />
      </div>
      <a href={googleStartUrl({ role, remember, next })} className="ui-button ui-button-secondary tw:w-full tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:font-medium" style={{ height: '2.75rem' }}>
        <GoogleLogo />
        Continue with Google
      </a>
    </>
  )
}
