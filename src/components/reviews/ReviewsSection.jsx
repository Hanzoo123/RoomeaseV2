import { useState } from 'react'
import { LoaderCircle, MessageSquareReply, Pencil, Star, Trash2 } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { timeAgo } from '../../data/mockData'
import { TextArea } from '../ui/form'
import { Notice } from '../ui'
import { StarInput, Stars } from './Stars'
import useListingReviews from './useListingReviews'

function initials(name) {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
}

function Summary({ reviews, rating }) {
  const counts = [5, 4, 3, 2, 1].map((star) => ({ star, count: reviews.filter((item) => item.rating === star).length }))
  return (
    <div className="ui-grid tw:gutter-6 tw:items-center">
      <div className="tw:sm:w-1/3 tw:text-center tw:sm:text-start">
        <p className="ui-display tw:font-bold tw:mb-0 tw:leading-none">{rating.count ? rating.average.toFixed(1) : '–'}</p>
        <Stars value={rating.average} size={18} className="tw:my-2" />
        <p className="ui-small tw:text-muted tw:mb-0">
          {rating.count} {rating.count === 1 ? 'review' : 'reviews'}
        </p>
      </div>
      <div className="tw:sm:w-2/3">
        {counts.map(({ star, count }) => (
          <div key={star} className="tw:flex tw:items-center tw:gap-2 ui-small tw:mb-1">
            <span className="tw:text-muted" style={{ width: '1.75rem' }}>
              {star}★
            </span>
            <div
              className="ui-meter rating-bar tw:grow"
              role="progressbar"
              aria-label={`${star} star reviews`}
              aria-valuenow={count}
              aria-valuemin={0}
              aria-valuemax={rating.count}
            >
              <div className="ui-meter-fill" style={{ width: `${rating.count ? (count / rating.count) * 100 : 0}%` }} />
            </div>
            <span className="tw:text-muted tw:text-end" style={{ width: '1.5rem' }}>
              {count}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function ReviewForm({ listing, existing, onSave, onDone }) {
  const toast = useToast()
  const [rating, setRating] = useState(existing?.rating ?? 0)
  const [comment, setComment] = useState(existing?.comment ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (!rating) return setError('Choose a star rating.')
    if (comment.trim().length < 10) return setError('Write at least a short sentence (10 characters or more).')
    setBusy(true)
    const result = await onSave({ rating, comment: comment.trim() })
    setBusy(false)
    if (!result.ok) return setError(result.error)
    setError('')
    toast(existing ? 'Your review was updated.' : 'Thanks! Your review is now posted.')
    onDone?.()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="tw:border tw:rounded-2xl tw:p-4 tw:sm:p-6 tw:flex tw:flex-col tw:gap-4">
      <p className="tw:font-semibold tw:mb-0">{existing ? 'Edit your review' : 'Rate your stay'}</p>
      <StarInput value={rating} onChange={setRating} name={`rating-${listing.id}`} />
      <TextArea
        id={`review-${listing.id}`}
        label="Your review"
        placeholder="What was it like living here? Mention cleanliness, safety, the landlord and the neighborhood."
        maxLength={600}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
      />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="tw:flex tw:gap-2 tw:justify-end">
        {onDone && existing && (
          <button type="button" className="ui-button ui-button-secondary" onClick={onDone}>
            Cancel
          </button>
        )}
        <button type="submit" className="ui-button ui-button-primary" disabled={busy}>
          {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Star size={16} aria-hidden="true" />}
          {existing ? 'Save review' : 'Post review'}
        </button>
      </div>
    </form>
  )
}

function ReplyForm({ review, onReply, onDone }) {
  const toast = useToast()
  const [text, setText] = useState(review.reply?.text ?? '')
  const [busy, setBusy] = useState(false)

  return (
    <form
      className="tw:mt-2 tw:flex tw:flex-col tw:gap-2"
      onSubmit={async (event) => {
        event.preventDefault()
        setBusy(true)
        const result = await onReply(review, text.trim())
        setBusy(false)
        if (!result.ok) return toast(result.error, 'error')
        toast(text.trim() ? 'Reply posted.' : 'Reply removed.')
        onDone()
      }}
    >
      <label htmlFor={`reply-${review.id}`} className="tw:sr-only">
        Reply to {review.name}
      </label>
      <textarea
        id={`reply-${review.id}`}
        className="ui-field"
        rows={2}
        maxLength={400}
        placeholder="Thank the boarder or respond to their feedback"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="tw:flex tw:gap-2 tw:justify-end">
        <button type="button" className="ui-button ui-button-small ui-button-secondary" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="ui-button ui-button-small ui-button-primary" disabled={busy}>
          {busy && <LoaderCircle size={14} className="spin" aria-hidden="true" />}
          Save reply
        </button>
      </div>
    </form>
  )
}

function ReviewItem({ review, landlordMode, ownerName, onEdit, onDelete, onReply }) {
  const toast = useToast()
  const [replying, setReplying] = useState(false)
  const isMine = review.mine

  return (
    <li className="tw:py-4 tw:border-t">
      <div className="tw:flex tw:gap-4">
        <span className="avatar avatar-soft">{initials(review.name)}</span>
        <div className="tw:grow" style={{ minWidth: 0 }}>
          <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-x-2">
            <span className="tw:font-semibold ui-small">{review.name}</span>
            {isMine && <span className="ui-tag ui-tint-primary ui-ink-primary">You</span>}
            <span className="text-xs tw:text-muted">· {timeAgo(review.date)}</span>
          </div>
          <Stars value={review.rating} size={13} className="tw:mt-1" />
          <p className="ui-small tw:mt-2 tw:mb-0" style={{ lineHeight: 1.65 }}>
            {review.comment}
          </p>

          {review.reply && !replying && (
            <div className="review-reply tw:rounded-xl tw:px-4 tw:py-2 tw:mt-2 ui-small">
              <span className="tw:font-semibold">{ownerName}</span> <span className="text-xs tw:text-muted">· Landlord reply</span>
              <p className="tw:mb-0 tw:mt-1">{review.reply.text}</p>
            </div>
          )}
          {replying && <ReplyForm review={review} onReply={onReply} onDone={() => setReplying(false)} />}

          <div className="tw:flex tw:gap-4 tw:mt-2">
            {landlordMode && !replying && (
              <button type="button" className="ui-button ui-button-link ui-button-small tw:p-0 tw:no-underline" onClick={() => setReplying(true)}>
                <MessageSquareReply size={14} aria-hidden="true" />
                {review.reply ? 'Edit reply' : 'Reply'}
              </button>
            )}
            {isMine && (
              <>
                {onEdit && <button type="button" className="ui-button ui-button-link ui-button-small tw:p-0 tw:no-underline" onClick={onEdit}>
                  <Pencil size={14} aria-hidden="true" />
                  Edit
                </button>}
                <button
                  type="button"
                  className="ui-button ui-button-link ui-button-small tw:p-0 ui-link-danger tw:no-underline"
                  onClick={async () => {
                    const result = await onDelete(review)
                    toast(result.ok ? 'Your review was deleted.' : result.error, result.ok ? 'info' : 'error')
                  }}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </li>
  )
}

// Rating summary, review list and (for eligible boarders) the review form.
export default function ReviewsSection({ listing, landlordMode = false }) {
  const { ownerOf } = useData()
  const { loading, error, reviews, rating, canReview, save, remove, reply } = useListingReviews(listing)
  const [editing, setEditing] = useState(false)
  const [showAll, setShowAll] = useState(false)

  const mine = reviews.find((item) => item.mine)
  const eligible = !landlordMode && canReview
  const visible = showAll ? reviews : reviews.slice(0, 4)
  const ownerName = ownerOf(listing).name

  return (
    <section className="ui-panel" id="reviews">
      <div className="ui-panel-body tw:p-6">
        <h2 className="ui-title-5 tw:font-semibold tw:mb-6"><Star aria-hidden="true" /> Ratings & reviews</h2>
        {loading ? (
          <div className="ui-skeleton-group" aria-busy="true" aria-label="Loading reviews">
            <span className="ui-skeleton tw:w-full tw:rounded-xl" style={{ height: '7rem' }} />
          </div>
        ) : error ? (
          <p className="ui-small tw:text-muted tw:mb-0">{error}</p>
        ) : (
          <>
            <Summary reviews={reviews} rating={rating} />

            {!landlordMode && (
              <div className="tw:mt-6">
                {eligible && (!mine || editing) && <ReviewForm key={mine?.id ?? 'new'} listing={listing} existing={mine} onSave={save} onDone={mine ? () => setEditing(false) : undefined} />}
                {!eligible && <p className="ui-small tw:text-muted bg-page tw:rounded-xl tw:px-4 tw:py-2 tw:mb-0">Boarders can review this place once the landlord records their move-in.</p>}
              </div>
            )}

            {reviews.length > 0 ? (
              <ul className="tw:list-none tw:pl-0 tw:mt-6 tw:mb-0">
                {visible.map((review) => (
                  <ReviewItem key={review.id} review={review} landlordMode={landlordMode} ownerName={ownerName} onEdit={eligible ? () => setEditing(true) : undefined} onDelete={remove} onReply={reply} />
                ))}
              </ul>
            ) : (
              <p className="ui-small tw:text-muted tw:mt-6 tw:mb-0">No reviews yet.</p>
            )}

            {reviews.length > 4 && (
              <button type="button" className="ui-button ui-button-secondary tw:w-full tw:mt-2" onClick={() => setShowAll((value) => !value)}>
                {showAll ? 'Show fewer reviews' : `Show all ${reviews.length} reviews`}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  )
}
