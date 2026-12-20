import { useState } from 'react'

/**
 * Reusable authentication button with loading state.
 * Disabled when processing or when required fields are empty.
 */
export default function AuthButton({ children, onClick, disabled = false, loading = false }) {
  const [isLoading, setIsLoading] = useState(false)

  const handleClick = async (e) => {
    setIsLoading(true)
    try {
      await onClick(e)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <button
      type="submit"
      onClick={handleClick}
      className="auth-button"
      disabled={disabled || isLoading}
    >
      {loading ? (
        <span className="button-loading">
          <svg
            className="spinner"
            viewBox="0 0 24 24"
            spin
            style={{ color: 'currentColor', width: '18px', height: '18px' }}
          >
            <circle
              className="spinner-circle"
              cx="12"
              cy="12"
              r="10"
              strokeWidth="2"
              pathLength="28.38"
            />
          </svg>
          Processing...
        </span>
      ) : children}
      {isLoading && !loading ? (
        <span className="button-loading">Processing...</span>
      ) : null}
    </button>
  )
}