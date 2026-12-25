export default function AuthInput({
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  disabled = false,
  showToggle = false,
  toggleState = false,
  onToggleChange,
  error,
  autoComplete,
}) {
  return (
    <div className="auth-input-group">
      {label && <label className="auth-label">{label}</label>}
      <div className={`auth-input-wrapper ${error ? 'has-error' : ''}`}>
        <input
          type={type}
          onChange={onChange}
          value={value}
          disabled={disabled}
          className="auth-input"
          placeholder={placeholder}
          autoComplete={autoComplete}
        />
        {showToggle && (
          <button
            type="button"
            className="auth-password-toggle"
            onClick={onToggleChange}
            aria-label={toggleState ? 'Hide password' : 'Show password'}
          >
            {toggleState ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {error && <p className="auth-error">{error}</p>}
    </div>
  )
}
