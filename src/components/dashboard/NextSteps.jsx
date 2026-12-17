import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

// The boarder's open loops (see boarderSteps in data/insights.js): what happened, and the one
// or two things to do about it.
function Action({ action, primary }) {
  const className = `ui-button tw:min-h-11 ${primary ? 'ui-button-primary' : 'ui-button-secondary'}`
  return (
    <Link to={action.to} className={className}>
      {action.label}
      {primary && <ArrowRight size={14} aria-hidden="true" />}
    </Link>
  )
}

export function NextSteps({ steps }) {
  let columnClass = 'tw:lg:w-1/2'
  if (steps.length === 1) columnClass = 'tw:w-full'
  if (steps.length === 3) columnClass = 'tw:lg:w-1/2 tw:xl:w-1/3'
  return (
    <div className="ui-grid tw:gutter-4">
      {steps.map((step) => (
        <div key={step.key} className={columnClass}>
          <article className="step-card tw:wrap-anywhere" data-tone={step.tone}>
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
