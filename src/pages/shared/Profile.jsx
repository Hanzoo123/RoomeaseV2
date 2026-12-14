import { useRef, useState } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { useAuth, validateEmail } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { ROLE_META } from '../../config/navigation'
import { resizeImage } from '../../data/images'
import { validatePhone } from '../../data/validation'
import Avatar from '../../components/ui/Avatar'
import { TextField } from '../../components/ui/form'
import { Notice, PageHeader } from '../../components/ui'

export default function Profile() {
  const { user, updateProfile, requestEmailChange } = useAuth()
  const { myListings, myReservations, favorites } = useData()
  const fileRef = useRef(null)
  const [form, setForm] = useState({ name: user.name, email: user.email, phone: user.phone ?? '' })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState(null)
  const [current, setCurrent] = useState('')
  const [emailCode, setEmailCode] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [saving, setSaving] = useState(false)
  const email = form.email.trim()
  const changingEmail = requestEmailChange && email.toLowerCase() !== user.email.toLowerCase()
  const needsCode = changingEmail && sentTo === email
  const toast = useToast()

  const set = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }))
    setErrors(({ [key]: _cleared, ...rest }) => rest)
    setStatus(null)
  }

  const highlights = {
    landlord: [
      ['Listings', myListings.length],
      ['Rooms available', myListings.reduce((sum, listing) => sum + listing.availableRooms, 0)],
    ],
    boarder: [
      ['Reservations', myReservations.length],
      ['Saved rooms', favorites.length],
    ],
  }[user.role]

  async function handlePhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return toast('Choose a photo (JPG, PNG or WebP).', 'error')
    if (file.size > 8 * 1024 * 1024) return toast('That photo is over 8 MB. Choose a smaller one.', 'error')
    try {
      const avatar = await resizeImage(file, 256, { square: true, quality: 0.85 })
      const result = await updateProfile({ avatar })
      toast(result.ok ? 'Profile photo updated.' : result.error, result.ok ? 'success' : 'error')
    } catch {
      toast('That photo couldn’t be read. Try another one.', 'error')
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (form.name.trim().length < 2) nextErrors.name = 'Enter your full name.'
    if (!validateEmail(form.email)) nextErrors.email = 'Enter a valid email address.'
    if (form.phone && !validatePhone(form.phone)) nextErrors.phone = 'Enter an 11-digit mobile number starting with 09, e.g. 0917 123 4567.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setSaving(true)
    try {
      if (changingEmail && !needsCode) {
        const result = await requestEmailChange(email, current)
        if (!result.ok) return setStatus({ tone: 'error', text: result.error })
        setCurrent('')
        setEmailCode('')
        setSentTo(email)
        setStatus({ tone: 'info', text: 'Check your new inbox for a six-digit code. Your current email remains active until you confirm.' })
        return
      }
      const changes = { name: form.name.trim(), email, phone: form.phone.trim() }
      if (needsCode) changes.emailCode = emailCode
      const result = await updateProfile(changes)
      if (!result.ok) return setStatus({ tone: 'error', text: result.error })
      setCurrent('')
      setEmailCode('')
      setSentTo('')
      setStatus(null)
      toast('Profile updated.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="content-narrow">
      <PageHeader title="My Profile" subtitle="This is what landlords and boarders see when you contact them." />

      <div className="ui-grid tw:gutter-6">
        <div className="tw:md:w-1/3">
          <aside className="ui-panel">
            <div className="ui-panel-body tw:p-6 tw:flex tw:flex-col tw:items-center tw:text-center">
              <Avatar person={user} className="avatar-lg" />
              <input ref={fileRef} type="file" accept="image/*" className="tw:hidden" onChange={handlePhoto} aria-label="Upload a profile photo" />
              <div className="tw:flex tw:gap-2 tw:mt-4">
                <button type="button" className="ui-button ui-button-small ui-button-secondary" onClick={() => fileRef.current?.click()}>
                  <Camera size={14} aria-hidden="true" />
                  {user.avatar ? 'Change photo' : 'Add photo'}
                </button>
                {user.avatar && (
                  <button
                    type="button"
                    className="ui-button ui-button-small ui-button-danger-outline"
                    aria-label="Remove profile photo"
                    onClick={async () => {
                      const result = await updateProfile({ avatar: null })
                      toast(result.ok ? 'Profile photo removed.' : result.error, result.ok ? 'info' : 'error')
                    }}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
              <p className="tw:font-semibold tw:mt-4 tw:mb-0">{user.name}</p>
              <p className="ui-small tw:text-muted tw:mb-0">{ROLE_META[user.role].label}</p>
              <dl className="ui-grid tw:w-full tw:border-t tw:pt-4 tw:mt-4 tw:mb-0">
                {highlights.map(([label, value]) => (
                  <div key={label} className="tw:w-1/2">
                    <dd className="tw:text-[1.25rem] tw:font-bold tw:mb-0">{value}</dd>
                    <dt className="text-xs tw:font-normal tw:text-muted">{label}</dt>
                  </div>
                ))}
              </dl>
            </div>
          </aside>
        </div>

        <div className="tw:md:w-2/3">
          <form onSubmit={handleSubmit} noValidate className="ui-panel">
            <div className="ui-panel-body tw:p-6 tw:flex tw:flex-col tw:gap-4">
              <h2 className="tw:text-[1rem] tw:font-semibold tw:mb-0">Personal information</h2>
              <TextField id="profile-name" label="Full name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
              <TextField id="profile-email" label="Email address" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
              {changingEmail && (needsCode ? (
                <>
                  <TextField id="email-code" label="Code sent to your new email" autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={emailCode} onChange={(event) => setEmailCode(event.target.value)} />
                  <button type="button" className="ui-button ui-button-link tw:self-start tw:p-0" onClick={() => { setSentTo(''); setEmailCode(''); setStatus(null) }}>Request a new code</button>
                </>
              ) : (
                <TextField id="email-change-password" label="Current password" type="password" autoComplete="current-password" value={current}
                  onChange={(event) => setCurrent(event.target.value)}
                  hint={user.google ? 'If you only sign in with Google, use Forgot password to set a RoomEase password first.' : 'Confirm your password to send a code to your new email.'} />
              ))}
              <TextField
                id="profile-phone"
                label="Mobile number"
                type="tel"
                autoComplete="tel"
                placeholder="0917 123 4567"
                hint={
                  { landlord: 'Shown to boarders on your listings.', boarder: 'Shared with landlords when you request a room.' }[user.role]
                }
                value={form.phone}
                onChange={set('phone')}
                error={errors.phone}
              />
              {status && <Notice tone={status.tone}>{status.text}</Notice>}
              <div className="tw:flex tw:justify-end">
                <button type="submit" className="ui-button ui-button-primary" disabled={saving}>
                  {changingEmail ? (needsCode ? 'Confirm and save' : 'Send confirmation code') : 'Save changes'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
