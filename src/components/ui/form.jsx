import FloatingSelect from './FloatingSelect'
function FieldShell({ id, label, hint, error, children }) {
  return (
    <div>
      {label && <label htmlFor={id} className="ui-label">{label}</label>}
      {children}
      {error ? (
        <div id={`${id}-error`} className="ui-field-error tw:block">
          {error}
        </div>
      ) : (
        hint && <div className="ui-hint">{hint}</div>
      )}
    </div>
  )
}

export function TextField({ id, label, hint, error, className = '', ...inputProps }) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`ui-field ${error ? 'ui-invalid' : ''} ${className}`}
        style={{ height: '2.75rem' }}
        {...inputProps}
      />
    </FieldShell>
  )
}

export function TextArea({ id, label, hint, error, ...inputProps }) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <textarea id={id} aria-invalid={Boolean(error)} className={`ui-field ${error ? 'ui-invalid' : ''}`} rows={4} {...inputProps} />
    </FieldShell>
  )
}

export function SelectField({ id, label, hint, error, children, ...selectProps }) {
  return (
    <FieldShell id={id} hint={hint} error={error}>
      <FloatingSelect id={id} label={label} className="select-field" aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined} {...selectProps}>
        {children}
      </FloatingSelect>
    </FieldShell>
  )
}

export function Toggle({ id, label, description, checked, onChange }) {
  return (
    <div className="tw:flex tw:items-start tw:justify-between tw:gap-4 tw:py-4">
      <div>
        <label htmlFor={id} className="ui-small tw:font-medium">
          {label}
        </label>
        {description && <p className="ui-small tw:text-muted tw:mb-0">{description}</p>}
      </div>
      <div className="ui-check ui-switch tw:mb-0">
        <input
          id={id}
          className="ui-checkbox"
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          style={{ width: '2.75rem', height: '1.4rem' }}
        />
      </div>
    </div>
  )
}
