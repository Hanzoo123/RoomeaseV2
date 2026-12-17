import Appearance from './Appearance'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, LogOut, RotateCcw, Settings2, ShieldCheck } from 'lucide-react'
import { USE_API } from '../../config/api'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { useLingering } from '../../hooks/useMotion'
import { passwordIsStrong } from '../../data/validation'
import AccountHeading from './AccountHeading'
import PasswordChecklist from '../../components/auth/PasswordChecklist'
import { TextField, Toggle } from '../../components/ui/form'
import { Modal, Notice, PageHeader } from '../../components/ui'

function PasswordForm() {
  const { user, changePassword } = useAuth()
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [status, setStatus] = useState(null)
  const toast = useToast()
  const [saving, setSaving] = useState(false)
  const set = (key) => (event) => {
    setStatus(null)
    setForm((value) => ({ ...value, [key]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!passwordIsStrong(form.next)) return setStatus({ tone: 'error', text: 'Your new password needs everything on the checklist.' })
    if (form.next === form.current) return setStatus({ tone: 'error', text: 'Choose a password you haven’t been using.' })
    if (form.next !== form.confirm) return setStatus({ tone: 'error', text: 'The new passwords don’t match.' })
    setSaving(true)
    const result = await changePassword(form.current, form.next)
    setSaving(false)
    if (!result.ok) return setStatus({ tone: 'error', text: result.error })
    setForm({ current: '', next: '', confirm: '' })
    setStatus(null)
    toast('Password changed. Use your new password next time you sign in.')
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="ui-panel">
      <div className="ui-panel-body tw:p-6 tw:flex tw:flex-col tw:gap-4">
        <AccountHeading icon={ShieldCheck}>Change password</AccountHeading>
        {user.google && (
          <p className="ui-small tw:text-muted tw:mb-0">
            You sign in with Google. To also sign in with a password, sign out and use “Forgot password” on the sign-in page to receive a code.
          </p>
        )}
        <TextField id="current-password" label="Current password" type="password" autoComplete="current-password" value={form.current} onChange={set('current')} />
        <div className="ui-grid tw:gutter-4">
          <div className="tw:sm:w-1/2">
            <TextField id="new-password" label="New password" type="password" autoComplete="new-password" aria-describedby="new-password-rules" value={form.next} onChange={set('next')} />
          </div>
          <div className="tw:sm:w-1/2">
            <TextField id="confirm-password" label="Confirm new password" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
          </div>
        </div>
        <PasswordChecklist password={form.next} id="new-password-rules" />
        {status && <Notice tone={status.tone}>{status.text}</Notice>}
        <div className="tw:flex tw:justify-end">
          <button type="submit" className="ui-button ui-button-primary" disabled={saving || !form.current || !form.next}>
            {saving ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </div>
    </form>
  )
}

// The same two saved preferences, worded for each role.
const TOGGLE_COPY = {
  boarder: {
    reservations: ['Reservation updates', 'Get notified when a landlord approves or declines your request.'],
    email: (email) => `Also email ${email} when a landlord approves or declines your request, or messages you.`,
    tips: ['New listings near you', 'Hear about new boarding houses in your preferred areas.'],
  },
  landlord: {
    reservations: ['New reservation requests', 'Get notified when a boarder requests a room.'],
    email: (email) => `Also email ${email} when a boarder requests a room, and when an admin approves, sends back, removes or restores your listing.`,
    tips: ['Listing tips', 'Occasional tips to get more reservations.'],
  },
}

export default function Settings() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { preferences, setPreferences, resetDemoData } = useData()
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetDialog, resetLeaving] = useLingering(confirmReset)
  const toast = useToast()
  const [pending, setPending] = useState(null)
  const displayedPreferences = { ...preferences, ...pending }
  const copy = TOGGLE_COPY[user.role]
  const save = async (changes) => {
    setPending(changes)
    const result = await setPreferences(changes)
    setPending(null)
    if (result.stale) return
    toast(result.ok ? 'Notification settings saved.' : result.error, result.ok ? 'success' : 'error')
  }

  return (
    <div className="account-page">
      <PageHeader title="Settings" icon={Settings2} eyebrow="Account" subtitle="Manage appearance, notifications and account security." />

      <div className="account-settings">
        <Appearance />
        <section className="ui-panel">
          <fieldset className="ui-panel-body tw:p-6 tw:min-w-0" disabled={Boolean(pending)} aria-label="Notifications">
            <AccountHeading icon={Bell}>Notifications</AccountHeading>
            <div className="tw:border-t">
              <Toggle
                id="pref-reservations"
                label={copy.reservations[0]}
                description={copy.reservations[1]}
                checked={displayedPreferences.reservationAlerts}
                onChange={(value) => save({ reservationAlerts: value })}
              />
            </div>
            <div className="tw:border-t">
              <Toggle
                id="pref-email"
                label="Email updates"
                description={copy.email(user.email)}
                checked={displayedPreferences.emailUpdates}
                onChange={(value) => save({ emailUpdates: value })}
              />
            </div>
            <div className="tw:border-t">
              <Toggle
                id="pref-tips"
                label={copy.tips[0]}
                description={copy.tips[1]}
                checked={displayedPreferences.listingTips}
                onChange={(value) => save({ listingTips: value })}
              />
            </div>
          </fieldset>
        </section>

        <PasswordForm />

        {/* Only the demo keeps its data in the browser; with the API it is in MySQL. */}
        {!USE_API && (
          <section className="ui-panel account-demo">
            <div className="ui-panel-body tw:p-6 tw:flex tw:flex-col tw:gap-4 tw:items-start">
              <AccountHeading icon={RotateCcw}>Demo data</AccountHeading>
              <p className="ui-small tw:text-muted tw:mb-0">Listings, reservations and notifications are saved in this browser. Reset them to start the demo over (accounts are kept).</p>
              <button type="button" onClick={() => setConfirmReset(true)} className="ui-button ui-button-secondary">
                <RotateCcw size={16} aria-hidden="true" />
                Reset demo data
              </button>
            </div>
          </section>
        )}

        <section className="ui-panel account-session">
          <div className="ui-panel-body tw:p-6 tw:flex tw:flex-col tw:sm:flex-row tw:sm:items-center tw:justify-between tw:gap-4">
            <div>
              <AccountHeading icon={LogOut}>Sign out</AccountHeading>
              <p className="ui-small tw:text-muted tw:mb-0">You’re signed in as {user.email}.</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                const outcome = await logout()
                if (!outcome.ok) return toast('Sign-out could not be confirmed. Please try again.', 'error')
                toast('You’ve been signed out.', 'info')
                navigate('/login', { replace: true, state: { role: user.role } })
              }}
              className="ui-button ui-button-danger-outline"
            >
              <LogOut size={16} aria-hidden="true" />
              Log out
            </button>
          </div>
        </section>

      </div>

      {resetDialog && (
        <Modal
          leaving={resetLeaving}
          title="Reset demo data?"
          onClose={() => setConfirmReset(false)}
          footer={
            <>
              <button type="button" onClick={() => setConfirmReset(false)} className="ui-button ui-button-secondary">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemoData()
                  setConfirmReset(false)
                  toast('Demo data restored.')
                }}
                className="ui-button ui-button-danger"
              >
                Reset
              </button>
            </>
          }
        >
          <p className="ui-small tw:text-muted tw:mb-0">New listings, reservations, favorites and notifications made in this browser will be replaced with the original demo data.</p>
        </Modal>
      )}
    </div>
  )
}
