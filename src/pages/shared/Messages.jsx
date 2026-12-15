import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, Inbox, LoaderCircle, MessageCircle, Search, Send } from 'lucide-react'
import { USE_API } from '../../config/api'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { formatDate, timeAgo } from '../../data/mockData'
import { prefersReducedMotion } from '../../hooks/useMotion'
import { PageHeader } from '../../components/ui'
import { Collection } from '../../components/dashboard/Collection'
import './account.css'
import Avatar from '../../components/ui/Avatar'
import useChat from './useChat'

const timeOnly = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })

function dayLabel(iso) {
  const date = new Date(iso)
  const today = new Date()
  const yesterday = new Date(Date.now() - 86400000)
  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return formatDate(iso)
}

function ConversationList({ conversations, activeId, role }) {
  const { state } = useLocation()
  const [query, setQuery] = useState(state?.filter ?? '')
  const returning = useRef(null)
  useEffect(() => {
    if (!activeId && returning.current) {
      returning.current.focus({ preventScroll: true })
      returning.current.scrollIntoView({ block: 'nearest' })
    }
  }, [activeId])
  const matches = conversations.filter((item) =>
    [item.otherName, item.listing?.name, item.listingName].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <>
      <div className="input-icon tw:m-4">
        <Search className="lead-icon" size={16} aria-hidden="true" />
        <input type="search" aria-label="Filter conversations by name or listing" placeholder="Name or listing"
          className="ui-field" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      {matches.length === 0 && <p className="tw:p-4 tw:text-muted ui-small">No matching conversations.</p>}
      <ul className="tw:list-none tw:pl-0 tw:mb-0">
        {matches.map((item) => {
          const last = item.lastMessage
          return (
            <li key={item.id}>
              <Link to={`/${role}/messages/${item.id}`} state={{ filter: query }}
                ref={state?.returnTo === item.id ? returning : null}
                className={`conversation-item tw:flex tw:gap-3 tw:px-4 tw:py-4 text-reset-link ${item.id === activeId ? 'active' : ''}`} aria-current={item.id === activeId ? 'page' : undefined}>
                <Avatar className="avatar-soft" person={{ name: item.otherName, avatar: item.otherAvatar }} />
                <div className="tw:grow" style={{ minWidth: 0 }}>
                  <div className="tw:flex tw:items-baseline tw:justify-between tw:gap-2">
                    <span className={`ui-small tw:truncate ${item.unread ? 'tw:font-bold' : 'tw:font-semibold'}`}>{item.otherName}</span>
                    {last && <span className="text-2xs tw:text-muted tw:shrink-0">{timeAgo(last.date)}</span>}
                  </div>
                  <p className="text-xs tw:text-muted tw:truncate tw:mb-1">{item.listing?.name ?? item.listingName ?? 'Removed listing'}</p>
                  <div className="tw:flex tw:items-center tw:gap-2">
                    <p className={`text-xs tw:truncate tw:mb-0 tw:grow ${item.unread ? 'tw:text-ink tw:font-medium' : 'tw:text-muted'}`}>{last ? last.text : 'No messages yet'}</p>
                    {item.unread > 0 && (
                      <span className="count-badge">
                        {item.unread}
                        <span className="tw:sr-only"> unread</span>
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Thread({ conversation, role }) {
  const { user } = useAuth()
  const { markConversationRead } = useData()
  const { ready, error, retry, messages, send: sendText } = useChat(conversation)
  const toast = useToast()
  // A question picked on the room page ("Worth asking the landlord") arrives as a draft.
  const location = useLocation()
  const [text, setText] = useState(() => location.state?.draft ?? '')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef(null)
  const messageCount = messages.length
  const threadRef = useRef(null)

  // The on-screen keyboard changes the visual viewport without resizing the page on iOS.
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const thread = threadRef.current
    const fit = () => {
      const keyboard = view.scale === 1 && view.height < document.documentElement.clientHeight - 80
      const log = scrollRef.current
      const atBottom = log && log.scrollTop + log.clientHeight >= log.scrollHeight - 1
      thread.toggleAttribute('data-keyboard', keyboard && (thread.contains(document.activeElement) || thread.hasAttribute('data-keyboard')))
      thread.style.setProperty('--chat-height', `${view.height}px`)
      thread.style.setProperty('--chat-top', `${view.offsetTop}px`)
      if (atBottom) log.scrollTop = log.scrollHeight
    }
    fit()
    view.addEventListener('resize', fit)
    view.addEventListener('scroll', fit)
    return () => {
      view.removeEventListener('resize', fit)
      view.removeEventListener('scroll', fit)
    }
  }, [])

  // Marks the chat read when it opens and when a message arrives (not on every re-render).
  const markRead = useRef(markConversationRead)
  useEffect(() => {
    markRead.current = markConversationRead
  })
  useEffect(() => {
    if (!USE_API) markRead.current(conversation.id)
  }, [conversation.id, messageCount])

  // Opening a chat jumps to the newest message; a message that arrives while it is open is
  // scrolled to gently.
  const previousCount = useRef(messageCount)
  useEffect(() => {
    const node = scrollRef.current
    if (!node) return
    const arrived = previousCount.current > 0 && messageCount > previousCount.current
    previousCount.current = messageCount
    node.scrollTo({ top: node.scrollHeight, behavior: arrived && !prefersReducedMotion() ? 'smooth' : 'auto' })
  }, [conversation.id, messageCount])

  // The messages that were there when the chat opened. Any other one slides in as it arrives.
  const [opened, setOpened] = useState(null)
  if (ready && !opened) setOpened(new Set(messages.map((message) => message.id)))

  async function send(event) {
    event?.preventDefault()
    const message = text.trim()
    if (!message || sending) return
    setSending(true)
    const result = await sendText(message)
    setSending(false)
    // On failure the text stays, so nothing typed is lost.
    if (!result.ok) return toast(result.error, 'error')
    setText((current) => current === text ? '' : current)
  }

  const listingLink = conversation.listing && (role === 'boarder' ? `/boarder/rooms/${conversation.listing.id}` : `/landlord/listings/${conversation.listing.id}`)

  return (
    <div ref={threadRef} className="chat-thread tw:flex tw:flex-col">
      <div className="tw:flex tw:items-center tw:gap-3 tw:px-3 tw:py-3 tw:border-b">
        <Link to={`/${role}/messages`} state={{ returnTo: conversation.id, filter: location.state?.filter }} replace className="ui-button ui-button-link tw:text-ink tw:p-1 tw:md:hidden" aria-label="Back to conversations">
          <ArrowLeft size={20} />
        </Link>
        <Avatar className="avatar-soft" person={{ name: conversation.otherName, avatar: conversation.otherAvatar }} />
        <div style={{ minWidth: 0 }}>
          <p className="tw:font-semibold ui-small tw:mb-0 tw:truncate">{conversation.otherName}</p>
          {listingLink ? (
            <Link to={listingLink} className="text-xs tw:no-underline tw:truncate tw:block">
              {conversation.listing.name}
            </Link>
          ) : (
            <span className="text-xs tw:text-muted tw:block tw:truncate">{conversation.listingName ?? 'Removed listing'}</span>
          )}
        </div>
        {listingLink && (
          <Link to={listingLink} className="ui-button ui-button-secondary tw:ms-auto tw:shrink-0" aria-label="View boarding house">
            <span className="tw:hidden tw:xl:inline">View listing</span><ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        )}
      </div>

      <div ref={scrollRef} className="chat-log tw:grow tw:overflow-y-auto tw:px-4 tw:py-4" aria-live="polite">
        {!ready ? (
          <div className="tw:flex tw:justify-center tw:my-12 tw:text-muted" aria-busy="true">
            <LoaderCircle size={20} className="spin" aria-label="Loading messages" />
          </div>
        ) : error ? (
          <div role="alert" className="ui-small tw:text-muted tw:text-center tw:my-12">
            {error} <button type="button" onClick={retry} className="ui-button ui-button-link">Try again</button>
          </div>
        ) : (
          messageCount === 0 && <p className="ui-small tw:text-muted tw:text-center tw:my-12">Say hello and ask anything about the room.</p>
        )}
        {messages.map((message, index) => {
          const mine = message.senderId === user.id
          const day = dayLabel(message.date)
          const showDay = index === 0 || day !== dayLabel(messages[index - 1].date)
          return (
            <div key={message.id}>
              {showDay && (
                <p className="tw:text-center tw:my-4">
                  <span className="ui-tag tw:rounded-full tw:bg-surface tw:text-muted tw:border tw:font-normal">{day}</span>
                </p>
              )}
              <div className={`tw:flex tw:mb-2 ${mine ? 'tw:justify-end' : 'tw:justify-start'}`}>
                <div className={`bubble ${mine ? 'bubble-mine' : 'bubble-theirs'} ${opened?.has(message.id) === false ? 'bubble-in' : ''}`}>
                  <p className="tw:mb-1" style={{ whiteSpace: 'pre-wrap' }}>
                    {message.text}
                  </p>
                  <span className="bubble-time">{timeOnly.format(new Date(message.date))}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <form onSubmit={send} className="chat-composer tw:flex tw:items-end tw:gap-2 tw:border-t">
        <label htmlFor="message-input" className="tw:sr-only">
          Message {conversation.otherName}
        </label>
        <textarea
          id="message-input"
          className="ui-field"
          rows={1}
          maxLength={1000}
          placeholder="Write a message…"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) send(event)
          }}
        />
        <button type="submit" className="ui-button ui-button-primary" disabled={!text.trim() || sending} aria-label="Send message"
          onMouseDown={(event) => event.preventDefault()}>
          {sending ? <LoaderCircle size={16} className="spin" /> : <Send size={16} />}
        </button>
      </form>
    </div>
  )
}

export default function Messages({ role }) {
  const { conversationId } = useParams()
  const { conversations, conversationsReady, conversationsError, reloadConversations, counts } = useData()
  // Links carry the id as text; conversations from MySQL have number ids.
  const active = conversations.find((item) => String(item.id) === conversationId)

  return (
    <div className={`account-page chat-page${active ? ' chat-active' : ''}`}>
      <PageHeader title="Messages" eyebrow="Inbox" icon={Inbox}
        subtitle={role === 'boarder' ? 'Chat with landlords about their rooms.' : 'Answer boarders’ questions about your listings.'}
        actions={counts.messages > 0 && <span className="account-count">{counts.messages} unread</span>}
      />
      <Collection label="your conversations" layout="rows" ready={conversationsReady} error={conversationsError} onRetry={reloadConversations}>
        <div className="ui-panel tw:overflow-hidden messages-shell">
          {conversations.length === 0 ? (
            <div className="empty-state tw:h-full tw:flex tw:flex-col tw:items-center tw:justify-center tw:text-center tw:p-6">
              <span className="icon-tile">
                <MessageCircle size={24} aria-hidden="true" />
              </span>
              <p className="tw:font-semibold tw:mt-4 tw:mb-1">No messages yet</p>
              <p className="ui-small tw:text-muted tw:mb-4" style={{ maxWidth: '22rem' }}>
                {role === 'boarder' ? 'Open any room and tap “Message landlord” to ask a question.' : 'When a boarder messages you about a listing, it shows up here.'}
              </p>
              {role === 'boarder' && (
                <Link to="/boarder/browse" className="ui-button ui-button-primary">
                  Browse rooms
                </Link>
              )}
            </div>
          ) : (
            <div className="chat-layout">
              <div className={`chat-list tw:h-full tw:overflow-y-auto ${conversationId ? 'tw:hidden tw:md:block' : ''}`}>
                <ConversationList conversations={conversations} activeId={active?.id} role={role} />
              </div>
              <div className={`tw:min-w-0 tw:h-full ${conversationId ? '' : 'tw:hidden tw:md:block'}`}>
                {active ? (
                  <Thread key={active.id} conversation={active} role={role} />
                ) : (
                  <div className="tw:h-full tw:flex tw:flex-col tw:items-center tw:justify-center tw:text-center tw:text-muted tw:p-6">
                    <span className="icon-tile"><MessageCircle size={24} aria-hidden="true" /></span>
                    <h2 className="overview-title tw:mt-4 tw:text-ink">{conversationId ? 'Conversation unavailable' : 'Choose a conversation'}</h2>
                    <p className="ui-small tw:mt-2 tw:mb-0">{conversationId ? 'This conversation no longer exists.' : 'Select a name to read messages and reply.'}</p>
                    {conversationId && <Link to={`/${role}/messages`} className="ui-button ui-button-secondary tw:mt-4">Back to conversations</Link>}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Collection>
    </div>
  )
}
