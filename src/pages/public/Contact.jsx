import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronDown, CircleUser, House, Link2, LoaderCircle, Mail, MapPin, MessageCircle, Send, UserPlus } from 'lucide-react'
import { USE_API } from '../../config/api'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { VSU_COORDS } from '../../data/mockData'
import { validateEmail } from '../../data/validation'
import MapView from '../../components/map/MapView'
import { Dots, Eyebrow, PageBanner, photo } from '../../components/site/SiteParts'
import { Notice } from '../../components/ui'
import { SelectField, TextArea, TextField } from '../../components/ui/form'

export const CONTACT_TOPICS = ['A listing is wrong', 'My account', 'Listing my boarding house', 'Something else']
const LIMITS = { name: 100, email: 150, message: 5000 }
// Same idea as the PHP site's throttle: one address can't post all afternoon. With the API
// the server counts (3 an hour per email); the demo counts what this browser sent.
const MAX_PER_HOUR = 3
const HOUR = 60 * 60 * 1000

// Answers checked against what the app does.
const FAQS = [
  ['Is RoomEase free?', 'Yes. Searching, saving rooms and listing a boarding house cost nothing, for boarders and landlords alike.'],
  ['How long before my listing appears?', 'An administrator reviews every new listing, usually within a few days. Until then it shows as “In review” in your listings, and boarders cannot see it yet.'],
  ['Why can boarders not see my listing?', 'A listing is shown only once it has been approved. If it needs changes, the reason is written on your listing; correct it and save, and it goes back for another review.'],
  ['Can I list more than one boarding house?', 'Yes. Each boarding house is its own listing, with its own rooms, photos and reviews.'],
  ['Do I need an account to look at rooms?', 'No. Anyone can open Find Place to Stay and every listing. An account is only needed to save rooms, request a room, message a landlord or post a boarding house.'],
  ['Will you ever ask for my password?', 'Never, by email, message or phone. If you have forgotten it, use “Forgot password” on the sign-in page and a code is sent to the email on your account.'],
]

const WHAT_TO_TELL = [
  { icon: Link2, title: 'A listing that is wrong or gone', body: 'Send the link, and what is out of date.' },
  { icon: CircleUser, title: 'An account problem', body: 'The email address on the account is enough. Never send us your password; we will never ask for it.' },
  { icon: UserPlus, title: 'A landlord who wants to list', body: 'You can sign up yourself, and we review the listing within a few days.', link: { to: '/signup', state: { role: 'landlord' }, label: 'Sign up as a landlord' } },
]

function validate(form) {
  const errors = {}
  if (!form.name.trim()) errors.name = 'Please tell us your name.'
  else if (form.name.length > LIMITS.name) errors.name = `Keep your name under ${LIMITS.name} characters.`
  if (!validateEmail(form.email)) errors.email = 'Please give an email address we can reply to.'
  else if (form.email.length > LIMITS.email) errors.email = `Keep the email under ${LIMITS.email} characters.`
  if (form.message.trim().length < 10) errors.message = 'Please write a little more, so we know how to help.'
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
    setForm((current) => ({ ...current, [key]: event.target.value }))
    setErrors(({ [key]: _cleared, ...rest }) => rest)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    const nextErrors = validate(form)
    setErrors(nextErrors)
    setError('')
    if (Object.keys(nextErrors).length) return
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
    <div id="send" className="round-card contact-card pill-form">
      <h2 className="contact-heading">Send a message</h2>
      <p className="lede-muted">It goes straight to the RoomEase team, and we reply to the address you give.</p>
      {sentTo && (
        <div className="mb-3">
          <Notice>Thank you. Your message has been sent, and we will reply to {sentTo}.</Notice>
        </div>
      )}
      <form onSubmit={handleSubmit} noValidate className="d-flex flex-column gap-3">
        <div className="row g-3">
          <div className="col-sm-6">
            <TextField id="contact-name" label="Your name" autoComplete="name" placeholder="Juan Dela Cruz" maxLength={LIMITS.name} value={form.name} onChange={set('name')} error={errors.name} />
          </div>
          <div className="col-sm-6">
            <TextField
              id="contact-email"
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
        <SelectField id="contact-topic" label="What is it about?" value={form.topic} onChange={set('topic')}>
          {CONTACT_TOPICS.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </SelectField>
        <TextArea
          id="contact-message"
          label="Message"
          rows={5}
          placeholder="A listing that is out of date, a question about your account, or anything else"
          maxLength={LIMITS.message}
          value={form.message}
          onChange={set('message')}
          error={errors.message}
        />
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

export default function Contact() {
  const [open, setOpen] = useState(0)

  return (
    <div className="page-enter">
      <PageBanner
        current="Contact Us"
        title="Contact"
        accent="RoomEase"
        lede="A listing that is no longer accurate, a question about your account, or anything else."
        image={photo('pages/contact-header')}
      />

      <section className="s-pad position-relative">
        <div className="container">
          <div className="row gy-5 gx-lg-5 align-items-center">
            <div className="col-lg-6">
              <ContactForm />
            </div>
            <div className="col-lg-6 position-relative ps-lg-5">
              <Dots style={{ top: '-3rem', right: '3rem' }} />
              <Eyebrow>Stay with us</Eyebrow>
              <h2 className="s-title">Contact us</h2>
              <p className="lede-muted mt-4">Pick whichever suits you. For anything about one particular room, the landlord on that listing will answer faster than we can.</p>
              <ul className="info-rows">
                <li>
                  <MapPin size={34} aria-hidden="true" />
                  <div>
                    <h3>Our place</h3>
                    <p>Baybay City, Leyte, Philippines</p>
                  </div>
                </li>
                <li>
                  <Mail size={34} aria-hidden="true" />
                  <div>
                    <h3>Email address</h3>
                    <p>
                      <a href="mailto:hello@roomease.ph">hello@roomease.ph</a>
                    </p>
                    <p className="small">For your account, a listing, or anything about the site. We answer ourselves, usually within a few days.</p>
                  </div>
                </li>
                <li>
                  <House size={34} aria-hidden="true" />
                  <div>
                    <h3>A question about a room</h3>
                    <p>The landlord’s number is on every listing.</p>
                    <Link to="/rooms" className="arrow-link mt-1">
                      Find a place to stay <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </li>
                <li>
                  <MessageCircle size={34} aria-hidden="true" />
                  <div>
                    <h3>Already a boarder?</h3>
                    <p>Use Messages in your dashboard to chat with a landlord about their listing.</p>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="pb-5" aria-label="Where RoomEase is">
        <div className="container">
          <div className="frame contact-map">
            <MapView markers={[{ id: 'vsu', coords: VSU_COORDS, label: 'VSU', active: true }]} center={VSU_COORDS} zoom={14} fit={false} label="Map of Baybay City, around VSU" style={{ height: '100%', borderRadius: 'var(--r-tag)' }} />
          </div>
        </div>
      </section>

      <section className="s-pad pt-0 position-relative">
        <Dots style={{ top: '-1rem', left: '16%' }} />
        <div className="container">
          <div className="text-center mb-5">
            <Eyebrow>What to tell us</Eyebrow>
            <h2 className="s-title">So we can help faster</h2>
          </div>
          <div className="row g-4">
            {WHAT_TO_TELL.map(({ icon: Icon, title, body, link }) => (
              <div key={title} className="col-md-4">
                <article className="service-card">
                  <Icon size={44} strokeWidth={1.75} aria-hidden="true" />
                  <h3>{title}</h3>
                  <p>{body}</p>
                  {link && (
                    <Link to={link.to} state={link.state} className="pill pill-primary pill-sm">
                      {link.label} <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  )}
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="s-pad pt-0">
        <div className="container" style={{ maxWidth: '52rem' }}>
          <div className="text-center mb-5">
            <Eyebrow>FAQ</Eyebrow>
            <h2 className="s-title">Questions people ask</h2>
          </div>
          <div className="faq-list">
            {FAQS.map(([question, answer], index) => {
              const expanded = open === index
              return (
                <div key={question} className={`faq-item ${expanded ? 'is-open' : ''}`}>
                  <h3>
                    <button type="button" aria-expanded={expanded} aria-controls={`contact-faq-${index}`} onClick={() => setOpen(expanded ? -1 : index)}>
                      {question}
                      <ChevronDown size={22} aria-hidden="true" />
                    </button>
                  </h3>
                  <div id={`contact-faq-${index}`} className="faq-answer" hidden={!expanded}>
                    <p>{answer}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
