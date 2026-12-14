import { Link } from 'react-router-dom'
import { ArrowRight, Compass } from 'lucide-react'

// The boarder's open loops (see boarderSteps in data/insights.js): what happened, and the one
// or two things to do about it.
function Action({ action, primary }) {
  const className = `ui-button ui-button-small ${primary ? 'ui-button-primary' : 'ui-button-secondary'}`
  return action.href ? (
    <a href={action.href} className={className}>
      {action.label}
    </a>
  ) : (
    <Link to={action.to} className={className}>
      {action.label}
      {primary && <ArrowRight size={14} aria-hidden="true" />}
    </Link>
  )
}

export function NextSteps({ steps, hasRequests }) {
  if (!steps.length) {
    return (
      <div className="step-card" data-tone="info">
        <span className="tone-chip">{hasRequests ? 'All caught up' : 'Nothing in motion yet'}</span>
        <h3 className="step-title">{hasRequests ? 'No replies or messages are waiting for you.' : 'You haven’t asked for a room yet.'}</h3>
        <p className="step-detail">{hasRequests ? 'New answers from landlords will show up here first.' : 'Start with the rooms closest to VSU, then save a few so the picks below fit what you like.'}</p>
        <div className="step-actions">
          <Link to="/boarder/browse" className="ui-button ui-button-small ui-button-primary">
            <Compass size={14} aria-hidden="true" />
            Browse rooms
          </Link>
        </div>
      </div>
    )
  }
  let columnClass = 'tw:lg:w-1/2'
  if (steps.length === 1) columnClass = 'tw:w-full'
  if (steps.length === 3) columnClass = 'tw:lg:w-1/2 tw:xl:w-1/3'
  return (
    <div className="ui-grid tw:gutter-4">
      {steps.map((step) => (
        <div key={step.key} className={columnClass}>
          <article className="step-card" data-tone={step.tone}>
            <span className="tone-chip">{step.label}</span>
            <h3 className="step-title">{step.title}</h3>
            {step.detail && <p className="step-detail">{step.detail}</p>}
            <div className="step-actions">
              {step.actions.map((action, index) => (
                <Action key={action.label} action={action} primary={index === 0} />
              ))}
            </div>
          </article>
        </div>
      ))}
    </div>
  )
}
