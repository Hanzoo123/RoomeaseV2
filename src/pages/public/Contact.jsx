import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronDown, House, KeyRound, LoaderCircle, Mail, MessageCircle, Send } from 'lucide-react'
import { USE_API } from '../../config/api'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { validateEmail } from '../../data/validation'
import { PageBanner, photo } from '../../components/site/SiteParts'
import { Notice } from '../../components/ui'
import { SelectField, TextArea, TextField } from '../../components/ui/form'
import '../../styles/contact.css'

const CONTACT_TOPICS = ['A listing is wrong', 'My account', 'Listing my boarding house', 'Something else']
const LIMITS = { name: 100, email: 150, message: 5000 }
// Same idea as the PHP site's throttle: one address can't post all afternoon. With the API
// the server counts (3 an hour per email); the demo counts what this browser sent.
const MAX_PER_HOUR = 3
const HOUR = 60 * 60 * 1000

const FAQS = [
  ['Can I browse rooms without an account?', 'Yes. You can search, compare houses and view the map without signing in. Create an account to save favorites, message a landlord or request a room.'],
  ['Does RoomEase charge a fee?', 'RoomEase is free for boarders and landlords. Ask the landlord about rent, deposits and any other move-in costs before you agree to a stay.'],
  ['Does requesting a room guarantee a bed?', 'The landlord needs to approve your request first. You can check its status under My Reservations in your boarder dashboard.'],
  ['How do I report an incorrect listing?', 'Choose “A listing is wrong” in the form above. Include the listing link or house name and tell us which details need updating.'],
  ['Why isn’t my boarding house visible yet?', 'An administrator reviews new listings before they appear in search. Check your listings for feedback, make any requested changes and save to submit again.'],
  ['Can I list more than one boarding house?', 'Yes. Create a separate listing for each house so boarders can see its rooms, photos and reviews.'],
]

const TOPIC_HINTS = {
  'A listing is wrong': 'Include the listing link or house name and tell us what needs updating.',
  'My account': 'Tell us what you tried and any error you saw.',
  'Listing my boarding house': 'Tell us the name of the house and where you need help.',
  'Something else': 'Describe your question and any details that might help.',
}

function validate(form) {
  const errors = {}
  if (!form.name.trim()) errors.name = 'Please tell us your name.'
  else if (form.name.length > LIMITS.name) errors.name = `Keep your name under ${LIMITS.name} characters.`
  if (!validateEmail(form.email)) errors.email = 'Please give an email address we can reply to.'
  else if (form.email.length > LIMITS.email) errors.email = `Keep the email under ${LIMITS.email} characters.`
  if (form.message.trim().length < 10) errors.message = 'Enter at least 10 characters.'
  else if (form.message.length > LIMITS.message) errors.message = `Keep the message under ${LIMITS.message} characters.`
  return errors
}

function ContactForm() {
  const { user } = useAuth()
  const { contactMessages, sendContactMessage } = useData()
  const toast = useToast()
  const blank = { name: user?.name ?? '', email: user?.email ?? '', topic: CONTACT_TOPICS[0], message: '', website: '' }
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [sending, setSending] = useState(false)

  const set = (key) => (event) => {
    setSentTo('')
    setForm((current) => ({ ...current, [key]: event.target.value }))
    setErrors(({ [key]: _cleared, ...rest }) => rest)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    const nextErrors = validate(form)
    setErrors(nextErrors)
    setError('')
    const firstError = Object.keys(nextErrors)[0]
    if (firstError) {
      event.currentTarget.elements.namedItem(firstError)?.focus()
      return
    }
    const email = form.email.trim()
    const since = new Date(Date.now() - HOUR).toISOString()
    const recent = contactMessages.filter((item) => item.email.toLowerCase() === email.toLowerCase() && item.date > since).length
    if (!USE_API && recent >= MAX_PER_HOUR) return setError('You have sent several messages already. Please try again in an hour.')
    // The hidden "website" field is a trap for bots: nothing is sent, and nothing says why.
    setSending(true)
    const result = await sendContactMessage({ name: form.name.trim(), email, topic: form.topic, message: form.message.trim(), website: form.website })
    setSending(false)
    if (!result.ok) {
      if (result.fields) setErrors(result.fields)
      setError(result.fields ? '' : result.error)
      return
    }
    setSentTo(email)
    setForm({ ...blank, message: '' })
    toast('Thank you. Your message has been sent.')
  }

  return (
    <div id="send" className="support-form">
      <h2 className="s-title">Send a message</h2>
      <p>We’ll reply to the email address you enter below.</p>
      {sentTo && (
        <div role="status" className="tw:mb-4">
          <Notice>Message sent. Look for our reply at {sentTo}.</Notice>
        </div>
      )}
      <form onSubmit={handleSubmit} noValidate className="tw:flex tw:flex-col tw:gap-4">
        <div className="ui-grid tw:gutter-4">
          <div className="tw:sm:w-1/2">
            <TextField id="contact-name" name="name" required label="Your name" autoComplete="name" placeholder="Juan Dela Cruz" maxLength={LIMITS.name} value={form.name} onChange={set('name')} error={errors.name} />
          </div>
          <div className="tw:sm:w-1/2">
            <TextField
              id="contact-email"
              name="email"
              required
              label="Your email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              maxLength={LIMITS.email}
              value={form.email}
              onChange={set('email')}
              error={errors.email}
            />
          </div>
        </div>
        <SelectField id="contact-topic" name="topic" label="Topic" error={errors.topic} value={form.topic} onChange={set('topic')}>
          {CONTACT_TOPICS.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </SelectField>
        <TextArea
          id="contact-message"
          name="message"
          required
          aria-describedby={errors.message ? 'contact-message-error' : undefined}
          label="Message"
          rows={5}
          placeholder={TOPIC_HINTS[form.topic]}
          maxLength={LIMITS.message}
          value={form.message}
          onChange={set('message')}
          error={errors.message}
        />
        <small>Keep passwords and verification codes out of your message.</small>
        <div className="honeypot" aria-hidden="true">
          <label htmlFor="contact-website">Leave this empty</label>
          <input id="contact-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <div>
          <button type="submit" className="pill pill-primary" disabled={sending}>
            {sending ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
            {sending ? 'Sending…' : 'Send message'}
          </button>
        </div>
      </form>
    </div>
  )
}

function HelpLinks() {
  return (
    <aside className="support-options reveal" aria-labelledby="support-options-heading">
      <h2 id="support-options-heading">Other ways to get help</h2>
      <div>
        <Mail aria-hidden="true" />
        <div>
          <h3>Email RoomEase</h3>
          <a href="mailto:hello@roomease.ph">hello@roomease.ph</a>
        </div>
      </div>
      <div>
        <MessageCircle aria-hidden="true" />
        <div>
          <h3>Ask about a room</h3>
          <p>Open the listing to ask the landlord about availability, house rules or a visit.</p>
          <Link viewTransition to="/rooms">Browse rooms <ArrowRight size={16} /></Link>
          <Link viewTransition to="/rooms?view=map#room-results">View map <ArrowRight size={16} /></Link>
        </div>
      </div>
      <div>
        <KeyRound aria-hidden="true" />
        <div>
          <h3>Trouble signing in?</h3>
          <Link viewTransition to="/forgot-password">Reset your password <ArrowRight size={16} /></Link>
        </div>
      </div>
      <div>
        <House aria-hidden="true" />
        <div>
          <h3>Have a room to rent?</h3>
          <Link viewTransition to="/signup" state={{ role: 'landlord' }}>Sign up as a landlord <ArrowRight size={16} /></Link>
        </div>
      </div>
    </aside>
  )
}

function Questions() {
  const [open, setOpen] = useState(0)
  return (
    <section id="faq" className="support-faq" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="s-title">Frequently asked questions</h2>
      <div>
        {FAQS.map(([question, answer], index) => {
          const expanded = open === index
          return (
            <div className="support-question reveal" key={question}>
              <h3>
                <button type="button" aria-expanded={expanded} aria-controls={`contact-faq-${index}`} onClick={() => setOpen(expanded ? -1 : index)}>
                  {question}
                  <ChevronDown size={20} aria-hidden="true" />
                </button>
              </h3>
              <div id={`contact-faq-${index}`} className="support-answer" aria-hidden={!expanded}>
                <p>{answer}</p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default function Contact() {
  return (
    <>
      <PageBanner
        current="Contact Us"
        title="Contact"
        accent="RoomEase"
        lede="Get help with your account, report a listing or ask about renting out a room in Baybay City."
        image={photo('pages/contact-header')}
      />
      <div className="ui-wrap s-pad support-page">
        <div className="support-main">
          <ContactForm />
          <HelpLinks />
        </div>
        <Questions />
      </div>
    </>
  )
}
