import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, KeyRound, Lock, Mail } from 'lucide-react'
import { USE_API } from '../config/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { passwordIsStrong, validateEmail } from '../data/validation'
import AuthShell, { IconField, usePasswordToggle } from '../components/auth/AuthShell'
import PasswordChecklist from '../components/auth/PasswordChecklist'
import { Notice } from '../components/ui'

const STEPS = ['Your email', 'Enter the code', 'New password']

// The PHP flow sends the code by email. Only the offline demo displays a local code.
export default function ForgotPassword() {
  const { user, requestPasswordReset, verifyResetCode, completePasswordReset } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const role = ['boarder', 'landlord'].includes(location.state?.role) ? location.state.role : 'boarder'
  const [step, setStep] = useState(0)
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [demoCode, setDemoCode] = useState(null)
  const [busy, setBusy] = useState(false)
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [passwordType, passwordToggle] = usePasswordToggle()
  const [error, setError] = useState('')

  if (user) return <Navigate to={`/${user.role}`} replace />

  // Runs one server step at a time, with the button disabled meanwhile.
  async function run(step) {
    setBusy(true)
    try {
      return await step()
    } finally {
      setBusy(false)
    }
  }

  async function sendCode(event) {
    event?.preventDefault()
    if (!validateEmail(email)) return setError('Enter the email address on your account.')
    const result = await run(() => requestPasswordReset(email))
    if (!result.ok) return setError(result.error)
    if (!USE_API) setDemoCode(result.demoCode ?? null)
    setCode('')
    setError('')
    setStep(1)
  }

  async function checkCode(event) {
    event.preventDefault()
    if (!/^\d{6}$/.test(code.trim())) return setError('Enter the 6-digit code.')
    const result = await run(() => verifyResetCode(email, code))
    if (!result.ok) return setError(result.error)
    setError('')
    setStep(2)
  }

  async function savePassword(event) {
    event.preventDefault()
    if (!passwordIsStrong(password)) return setError('Your new password needs everything on the list.')
    if (password !== confirm) return setError('The passwords don’t match.')
    const result = await run(() => completePasswordReset(email, password))
    if (!result.ok) {
      setStep(0)
      return setError(result.error)
    }
    toast('Password changed. Sign in with your new password.')
    navigate('/login', { replace: true, state: { role, email } })
  }

  return (
    <AuthShell role={role}>
      <Link to="/login" state={{ role }} className="tw:inline-flex tw:items-center tw:gap-1 ui-small tw:font-medium ui-link-muted tw:no-underline tw:mb-4">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to sign in
      </Link>
      <h2 className="ui-title-3 tw:font-bold tracking-tight tw:mb-1">Reset your password</h2>
      <p className="ui-small tw:text-muted tw:mb-6">
        {USE_API ? 'We’ll send a code to the email on your account.' : 'Enter the email on your demo account.'}
      </p>

      <ol className="reset-steps tw:list-none tw:pl-0 tw:flex tw:gap-2 tw:mb-6" aria-label="Steps">
        {STEPS.map((label, index) => (
          <li key={label} className={`tw:flex-auto ${index <= step ? 'done' : ''}`} aria-current={index === step ? 'step' : undefined}>
            <span className="text-2xs tw:font-semibold tw:uppercase">Step {index + 1}</span>
            <span className="tw:block ui-small">{label}</span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <form onSubmit={sendCode} noValidate className="tw:flex tw:flex-col tw:gap-4">
          <IconField
            id="reset-email"
            label="Email address"
            icon={Mail}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          {error && <Notice tone="error">{error}</Notice>}
          <button type="submit" className="ui-button ui-button-primary tw:w-full" style={{ height: '2.75rem' }} disabled={busy}>
            Send code
          </button>
        </form>
      )}

      {step === 1 && (
        <form onSubmit={checkCode} noValidate className="tw:flex tw:flex-col tw:gap-4">
          {USE_API ? (
            <p className="ui-small tw:mb-0">
              If an account uses <strong>{email}</strong>, check your inbox and spam folder for a 6-digit code. It works for 10 minutes.
            </p>
          ) : (
            <div className="dashed-box tw:bg-surface tw:rounded-xl tw:p-4 ui-small">
              <p className="text-xs tw:font-semibold tw:uppercase tw:text-muted tw:mb-1">Demo inbox</p>
              {demoCode ? (
                <p className="tw:mb-0">Your demo code is <strong className="tw:text-[1.25rem] tw:font-mono tw:ms-1">{demoCode}</strong>.</p>
              ) : (
                <p className="tw:mb-0 tw:text-muted">No active demo account uses this email.</p>
              )}
            </div>
          )}
          <IconField
            id="reset-code"
            label="6-digit code"
            icon={KeyRound}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="123456"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          />
          {error && <Notice tone="error">{error}</Notice>}
          <button type="submit" className="ui-button ui-button-primary tw:w-full" style={{ height: '2.75rem' }} disabled={busy}>
            Check code
          </button>
          <div className="tw:flex tw:justify-between ui-small">
            <button type="button" className="ui-button ui-button-link tw:p-0 ui-small tw:no-underline" onClick={() => {
                setStep(0)
                setError('')
              }}>
              Use another email
            </button>
            <button type="button" className="ui-button ui-button-link tw:p-0 ui-small tw:no-underline" onClick={() => sendCode()}>
              Send a new code
            </button>
          </div>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={savePassword} noValidate className="tw:flex tw:flex-col tw:gap-4">
          <IconField
            id="reset-password"
            label="New password"
            icon={Lock}
            type={passwordType}
            autoComplete="new-password"
            aria-describedby="reset-password-rules"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            trailing={passwordToggle}
          />
          <PasswordChecklist password={password} id="reset-password-rules" />
          <IconField id="reset-confirm" label="Confirm new password" icon={Lock} type={passwordType} autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
          {error && <Notice tone="error">{error}</Notice>}
          <button type="submit" className="ui-button ui-button-primary tw:w-full" style={{ height: '2.75rem' }} disabled={busy}>
            Save new password
          </button>
        </form>
      )}
    </AuthShell>
  )
}
