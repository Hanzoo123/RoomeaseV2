import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Lock, Mail, Phone, User } from 'lucide-react'
import { ROLE_META } from '../config/navigation'
import { useAuth, validateEmail } from '../context/AuthContext'
import { passwordIsStrong, validatePhone } from '../data/validation'
import PasswordChecklist from '../components/auth/PasswordChecklist'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { pathAfterSignIn } from '../context/SitePaths'
import AuthShell, { IconField, RoleTabs, usePasswordToggle } from '../components/auth/AuthShell'
import GoogleButton from '../components/auth/GoogleButton'
import { Notice } from '../components/ui'

const EMPTY = { name: '', email: '', phone: '', password: '', confirm: '' }

function validate(form) {
  const errors = {}
  if (form.name.trim().split(/\s+/).length < 2) errors.name = 'Enter your first and last name.'
  if (!validateEmail(form.email)) errors.email = 'Enter a valid email address.'
  if (!validatePhone(form.phone)) errors.phone = 'Enter an 11-digit mobile number starting with 09, e.g. 0917 123 4567.'
  if (!passwordIsStrong(form.password)) errors.password = 'Your password needs everything on the list below.'
  if (form.confirm !== form.password) errors.confirm = 'Passwords don’t match.'
  return errors
}

export default function Signup() {
  const { user, register } = useAuth()
  const { logEventAs } = useData()
  const navigate = useNavigate()
  const location = useLocation()
  const [role, setRole] = useState(location.state?.role ?? 'boarder')
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [passwordType, passwordToggle] = usePasswordToggle()
  const toast = useToast()

  // Also covers the render right after signing in, so it must agree with handleSubmit.
  if (user) return <Navigate to={pathAfterSignIn(location.state?.from, user.role)} replace />

  const set = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }))
    setErrors(({ [key]: _cleared, ...rest }) => rest)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return setError('')
    if (!agreed) return setError('Please agree to the Terms & Conditions to continue.')

    setBusy(true)
    const result = await register({ name: form.name, email: form.email, phone: form.phone, password: form.password, role })
    setBusy(false)
    if (!result.ok) {
      if (result.fields) setErrors(result.fields)
      return setError(result.error)
    }
    logEventAs(result.user, 'user.created', 'user', result.user.id, result.user.name, `Signed up as a ${role}`)
    toast('Account created. Welcome to RoomEase!')
    navigate(pathAfterSignIn(location.state?.from, role), { replace: true })
  }

  return (
    <AuthShell role={role}>
      <h2 className="ui-title-3 tw:font-bold tracking-tight tw:mb-1">Create your account</h2>
      <p className="ui-small tw:text-muted tw:mb-6">Choose how you’ll use RoomEase.</p>

      <RoleTabs role={role} onChange={setRole} label="I am a" />
      <p className="text-xs tw:text-muted tw:mt-2 tw:mb-0">{role === 'boarder' ? 'Looking for a room to rent.' : 'Renting out rooms in a boarding house.'}</p>

      <form onSubmit={handleSubmit} noValidate className="tw:flex tw:flex-col tw:gap-4 tw:mt-4">
        <IconField id="name" label="Full name" icon={User} autoComplete="name" placeholder="Juan Dela Cruz" value={form.name} onChange={set('name')} error={errors.name} />
        <IconField id="email" label="Email address" icon={Mail} type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set('email')} error={errors.email} />
        <IconField id="phone" label="Mobile number" icon={Phone} type="tel" autoComplete="tel" placeholder="0917 123 4567" value={form.phone} onChange={set('phone')} error={errors.phone} />
        <div className="ui-grid tw:gutter-4">
          <div className="tw:sm:w-1/2">
            <IconField
              id="password"
              label="Password"
              icon={Lock}
              type={passwordType}
              autoComplete="new-password"
              placeholder="8+ characters"
              aria-describedby="password-rules"
              value={form.password}
              onChange={set('password')}
              error={errors.password}
              trailing={passwordToggle}
            />
          </div>
          <div className="tw:sm:w-1/2">
            <IconField id="confirm" label="Confirm password" icon={Lock} type={passwordType} autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
          </div>
        </div>
        <PasswordChecklist password={form.password} id="password-rules" />

        <div className="ui-check ui-small tw:mb-0">
          <input id="agree" type="checkbox" className="ui-checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
          <label htmlFor="agree" className="ui-check-label">
            I agree to the RoomEase{' '}
            <Link to="/terms" target="_blank" rel="noopener">
              Terms & Conditions
            </Link>{' '}
            and{' '}
            <Link to="/privacy" target="_blank" rel="noopener">
              Privacy Policy
            </Link>
            .
          </label>
        </div>

        {error && <Notice tone="error">{error}</Notice>}

        <button type="submit" className="ui-button ui-button-primary tw:w-full" style={{ height: '2.75rem' }} disabled={busy}>
          Create {ROLE_META[role].label} account
        </button>
      </form>

      <GoogleButton role={role} next={location.state?.from} />

      <p className="ui-small tw:text-muted tw:text-center tw:mt-6 tw:mb-0">
        Already have an account?{' '}
        <Link to="/login" state={{ role, from: location.state?.from }} className="tw:font-semibold tw:no-underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}
