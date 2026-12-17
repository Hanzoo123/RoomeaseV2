import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { CircleAlert, Lock, Mail } from 'lucide-react'
import { ADMIN_PANEL_URL, ROLE_META } from '../config/navigation'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { API_DEMO_PASSWORDS, USE_API } from '../config/api'
import { DEMO_USERS } from '../data/mockData'
import { pathAfterSignIn } from '../context/SitePaths'
import AuthShell, { IconField, RoleTabs, usePasswordToggle } from '../components/auth/AuthShell'
import GoogleButton from '../components/auth/GoogleButton'

// Why "Continue with Google" sent the person back here (the API passes a code, not text).
const GOOGLE_ERRORS = {
  expired: 'That Google sign-in expired or was started in another tab. Please try again.',
  cancelled: 'Google sign-in was cancelled.',
  failed: 'Google sign-in couldn’t be completed. Please try again, or use your email and password.',
  'not-set-up': 'Google sign-in isn’t set up on this server yet. Please use your email and password.',
  admin: 'Admins and super admins sign in to the admin panel, with their username or email and password.',
  'other-google': 'That email address is already linked to a different Google account.',
  removed: 'That account has been removed. Please contact the RoomEase team.',
  deactivated: 'Your account is deactivated. Please contact the RoomEase team.',
}

// The demo accounts' passwords in MySQL (API) or in this browser (demo mode).
const demoPassword = (account) => (USE_API ? API_DEMO_PASSWORDS[account.role] : account.password)

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const googleError = GOOGLE_ERRORS[params.get('googleError')]
  const [role, setRole] = useState(location.state?.role ?? (params.get('role') === 'landlord' ? 'landlord' : 'boarder'))
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [password, setPassword] = useState('')
  const [passwordType, passwordToggle] = usePasswordToggle()
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState(googleError ?? '')
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  // Also covers the render right after signing in, so it must agree with handleSubmit.
  if (user) return <Navigate to={pathAfterSignIn(location.state?.from, user.role)} replace />

  function fillDemo(account) {
    setRole(account.role)
    setEmail(account.email)
    setPassword(demoPassword(account))
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }
    setBusy(true)
    const result = await login({ email, password, role, remember })
    setBusy(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    toast(`Welcome back, ${result.firstName}!`)
    navigate(pathAfterSignIn(location.state?.from, role), { replace: true })
  }

  return (
    <AuthShell role={role}>
      <h2 className="ui-title-3 tw:font-bold tracking-tight tw:mb-1">Welcome back</h2>
      <p className="ui-small tw:text-muted tw:mb-6">Sign in to your RoomEase account.</p>

      <RoleTabs
        role={role}
        onChange={(nextRole) => {
          setRole(nextRole)
          setError('')
        }}
      />

      <form onSubmit={handleSubmit} noValidate className="tw:flex tw:flex-col tw:gap-4 tw:mt-6">
        <IconField
          id="email"
          label="Email address"
          icon={Mail}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <IconField
          id="password"
          label="Password"
          icon={Lock}
          type={passwordType}
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          trailing={passwordToggle}
        />

        <div className="tw:flex tw:items-center tw:justify-between ui-small">
          <div className="ui-check tw:mb-0">
            <input id="remember" type="checkbox" className="ui-checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
            <label htmlFor="remember" className="ui-check-label">
              Remember me
            </label>
          </div>
          <Link to="/forgot-password" state={{ role, email: email.trim() }} className="ui-small tw:font-medium tw:no-underline">
            Forgot password?
          </Link>
        </div>

        {error && (
          <div role="alert" className="ui-notice ui-notice-danger tw:flex tw:items-start tw:gap-2 ui-small tw:py-2 tw:px-4 tw:mb-0">
            <CircleAlert size={16} className="tw:shrink-0 tw:mt-1" aria-hidden="true" />
            {error}
          </div>
        )}

        <button type="submit" className="ui-button ui-button-primary tw:w-full" style={{ height: '2.75rem' }} disabled={busy}>
          Sign in as {ROLE_META[role].label}
        </button>
      </form>

      <GoogleButton role={role} remember={remember} next={location.state?.from} />

      <p className="ui-small tw:text-muted tw:text-center tw:mt-6 tw:mb-0">
        New to RoomEase?{' '}
        <Link to="/signup" state={{ role, from: location.state?.from }} className="tw:font-semibold tw:no-underline">
          Create an account
        </Link>
      </p>
      <p className="ui-small tw:text-center tw:mt-2 tw:mb-0">
        <a href={ADMIN_PANEL_URL} className="ui-link-muted">
          Admin or super admin? Sign in to the admin panel
        </a>
      </p>

      {import.meta.env.DEV && (
        <div className="dashed-box tw:bg-surface tw:rounded-xl tw:p-4 tw:mt-6">
          <p className="text-xs tw:font-semibold tw:uppercase tw:text-muted tw:mb-4" style={{ letterSpacing: '0.05em' }}>
            Demo accounts
          </p>
          <ul className="tw:list-none tw:pl-0 tw:flex tw:flex-col tw:gap-4 tw:mb-0">
            {DEMO_USERS.filter((account) => account.demo).map((account) => (
              <li key={account.id} className="tw:flex tw:items-center tw:justify-between tw:gap-4 ui-small">
                <div style={{ minWidth: 0 }}>
                  <p className="tw:font-medium tw:mb-0">
                    {account.name} <span className="tw:text-muted">· {ROLE_META[account.role].label}</span>
                  </p>
                  <p className="text-xs tw:text-muted tw:truncate tw:mb-0">
                    {account.email} / {demoPassword(account)}
                  </p>
                </div>
                <button type="button" onClick={() => fillDemo(account)} className="ui-button ui-button-small ui-button-secondary tw:shrink-0">
                  Use
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </AuthShell>
  )
}
